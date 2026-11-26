// BARU: sinkronkan konten website dengan Google Apps Script dan Google Sheets.
const GOOGLE_APPS_SCRIPT_PUBLIC_URL =
    "https://script.google.com/macros/s/AKfycbyjvb1a7YMolbyfOdrmm7BV4nmLDdEM96Cb6IPmwGy8QaU4F0PtU-v19Dwn7jmCgEPnPg/exec";

function createDynamicElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
}

async function getPublicRows(section) {
    if (GOOGLE_APPS_SCRIPT_PUBLIC_URL.startsWith("GANTI_DENGAN")) return [];

    return new Promise((resolve, reject) => {
        const callbackName = `gk2SheetsCallback_${Date.now()}_${Math.random().toString(36).slice(2)}`;
        const script = document.createElement("script");
        const url = new URL(GOOGLE_APPS_SCRIPT_PUBLIC_URL);
        let settled = false;

        const timeout = window.setTimeout(() => {
            finish(new Error("Apps Script tidak mengembalikan data. Pastikan Web App dapat diakses tanpa login Google."));
        }, 15000);

        function finish(error, payload) {
            if (settled) return;
            settled = true;
            window.clearTimeout(timeout);
            delete window[callbackName];
            script.remove();

            if (error) {
                reject(error);
                return;
            }
            if (!payload || !payload.ok) {
                reject(new Error(payload?.error || "Konten tidak dapat dimuat."));
                return;
            }
            resolve(payload.data || []);
        }

        window[callbackName] = (payload) => finish(null, payload);
        url.searchParams.set("public", "true");
        url.searchParams.set("section", section);
        url.searchParams.set("callback", callbackName);
        script.onerror = () => finish(new Error("Gagal memuat data dari Apps Script."));
        script.src = url.toString();
        document.head.append(script);
    });
}

function activeRows(rows) {
    return rows.filter((row) => String(row.active).toLowerCase() !== "false");
}

function renderGoogleTeachers(rows) {
    const track = document.querySelector(".daftar-gr");
    if (!track) return;

    const fragment = document.createDocumentFragment();
    activeRows(rows).forEach((data) => {
        const card = createDynamicElement("article", "card-gr");
        const image = document.createElement("img");
        image.src = data.imageUrl;
        image.alt = data.imageAlt || data.name || "Foto guru";
        image.loading = "lazy";
        card.append(image, createDynamicElement("h3", "", data.name));
        if (data.role) card.append(createDynamicElement("span", "", data.role));
        if (data.subject) card.append(createDynamicElement("p", "", data.subject));
        fragment.append(card);
    });

    track.prepend(fragment);
}

function renderGoogleGallery(rows) {
    const galeri = document.querySelector("#galeriContent");
    if (!galeri) return;

    const fragment = document.createDocumentFragment();
    rows.forEach((data) => {
        if (!data.imageUrl) return;
        const card = createDynamicElement("button", "galeri-item");
        card.type = "button";
        card.setAttribute("aria-label", data.title || "Buka foto kegiatan");
        const image = document.createElement("img");
        image.src = data.imageUrl;
        image.alt = data.imageAlt || data.title || "Foto kegiatan";
        image.loading = "lazy";
        card.append(image);
        fragment.append(card);
    });

    galeri.prepend(fragment);
}

function renderGoogleAchievements(rows) {
    const grid = document.querySelector(".prestasi-grid");
    if (!grid) return;

    const fragment = document.createDocumentFragment();
    activeRows(rows).forEach((data) => {
        if (!data.imageUrl) return;
        const item = createDynamicElement("figure", "prestasi-item");
        const image = document.createElement("img");
        image.src = data.imageUrl;
        image.alt = data.imageAlt || data.title || "Prestasi sekolah";
        image.loading = "lazy";
        item.append(image);
        fragment.append(item);
    });

    grid.prepend(fragment);
}

function renderGoogleFacilities(rows) {
    const timeline = document.querySelector(".fasilitas-timeline");
    if (!timeline) return;

    const fragment = document.createDocumentFragment();
    activeRows(rows).forEach((data) => {
        if (!data.imageUrl) return;
        const card = createDynamicElement("article", "fasilitas-card");
        const image = document.createElement("img");
        image.src = data.imageUrl;
        image.alt = data.imageAlt || data.name || "Fasilitas sekolah";
        image.loading = "lazy";
        const info = createDynamicElement("div", "fasilitas-info");
        info.append(createDynamicElement("h3", "", data.name));
        if (data.description) info.append(createDynamicElement("p", "", data.description));
        card.append(image, info);
        fragment.append(card);
    });

    timeline.prepend(fragment);
}

function renderGoogleExtracurricular(rows) {
    const grid = document.querySelector(".eskul-grid");
    if (!grid) return;

    const fragment = document.createDocumentFragment();
    activeRows(rows).forEach((data) => {
        if (!data.imageUrl) return;
        const item = createDynamicElement("figure", "eskul-item");
        item.tabIndex = 0;
        const image = document.createElement("img");
        image.src = data.imageUrl;
        image.alt = data.imageAlt || data.name || "Ekstrakurikuler";
        image.loading = "lazy";
        const caption = createDynamicElement("figcaption");
        caption.append(createDynamicElement("h3", "", data.name));
        item.append(image, caption);
        fragment.append(item);
    });

    grid.prepend(fragment);
}

async function loadGoogleSheetsContent() {
    if (GOOGLE_APPS_SCRIPT_PUBLIC_URL.startsWith("GANTI_DENGAN")) return;

    const sections = [
        "Achievements",
        "Gallery",
        "Teachers",
        "Facilities",
        "Extracurricular"
    ];

    const results = await Promise.allSettled(
        sections.map((section) => getPublicRows(section))
    );

    results.forEach((result, index) => {
        if (result.status === "fulfilled") return;
        console.error(`Konten ${sections[index]} gagal dimuat:`, result.reason);
    });

    if (results[0].status === "fulfilled") renderGoogleAchievements(results[0].value);
    if (results[1].status === "fulfilled") renderGoogleGallery(results[1].value);
    if (results[2].status === "fulfilled") renderGoogleTeachers(results[2].value);
    if (results[3].status === "fulfilled") renderGoogleFacilities(results[3].value);
    if (results[4].status === "fulfilled") renderGoogleExtracurricular(results[4].value);

    document.dispatchEvent(new Event("google-sheets-content-updated"));
}

loadGoogleSheetsContent();

function urlFoto(url) {
    const cocok = String(url || "").match(/[?&]id=([\w-]+)/);
    return cocok
        ? `https://drive.google.com/thumbnail?id=${cocok[1]}&sz=w1000`
        : String(url || "");
}