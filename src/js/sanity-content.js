const SANITY_PROJECT_ID = "1e7hsh5j";
const SANITY_DATASET = "production";
const SANITY_API_VERSION = "2025-01-01";
const SANITY_API_URL = `https://${SANITY_PROJECT_ID}.api.sanity.io/v${SANITY_API_VERSION}/data/query/${SANITY_DATASET}`;

async function querySanity(query) {
    const url = new URL(SANITY_API_URL);
    url.searchParams.set("query", query);

    const response = await fetch(url, {
        headers: { Accept: "application/json" },
        cache: "no-store",
    });

    if (!response.ok) {
        throw new Error(`Sanity mengembalikan HTTP ${response.status}`);
    }

    const payload = await response.json();
    if (!Array.isArray(payload.result)) {
        throw new Error("Respons Sanity tidak berisi daftar konten.");
    }

    return payload.result;
}

function buatElemen(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
}

function renderGuru(guru) {
    const daftar = document.querySelector(".daftar-gr");
    const fragmen = document.createDocumentFragment();

    guru.forEach((data) => {
        const card = buatElemen("article", "card-gr");
        const image = document.createElement("img");
        image.src = data.imageUrl;
        image.alt = data.imageAlt || data.name;
        image.loading = "lazy";
        card.append(image, buatElemen("h3", "", data.name));

        if (data.role) card.append(buatElemen("span", "", data.role));
        if (data.subject) card.append(buatElemen("p", "", data.subject));

        fragmen.append(card);
    });

    daftar.prepend(fragmen);
}

function renderKegiatan(kegiatan) {
    const galeri = document.querySelector("#galeriContent");
    const fragmen = document.createDocumentFragment();

    kegiatan.forEach((data) => {
        const card = buatElemen("button", "galeri-item");
        card.type = "button";
        card.setAttribute("aria-label", data.title || "Buka foto kegiatan");

        const image = document.createElement("img");
        image.src = data.imageUrl;
        image.alt = data.imageAlt || data.title || "Foto kegiatan sekolah";
        image.loading = "lazy";
        card.append(image);
        fragmen.append(card);
    });

    galeri.prepend(fragmen);
}

async function muatKontenSanity() {
    const hasil = await Promise.allSettled([
        querySanity(
            '*[_type == "teacher" && defined(name) && defined(image.asset)] | order(order asc, name asc) { _id, name, role, subject, imageAlt, "imageUrl": image.asset->url }'
        ),
        querySanity(
            '*[_type == "activity" && defined(image.asset)] | order(date desc, _createdAt desc) [0...30] { _id, title, date, imageAlt, "imageUrl": image.asset->url }'
        ),
    ]);

    const [guru, kegiatan] = hasil;
    if (guru.status === "fulfilled" && guru.value.length > 0) {
        renderGuru(guru.value);
    } else if (guru.status === "rejected") {
        console.error("Konten guru dari Sanity gagal dimuat:", guru.reason);
    }

    if (kegiatan.status === "fulfilled" && kegiatan.value.length > 0) {
        renderKegiatan(kegiatan.value);
    } else if (kegiatan.status === "rejected") {
        console.error("Konten kegiatan dari Sanity gagal dimuat:", kegiatan.reason);
    }

    if (
        (guru.status === "fulfilled" && guru.value.length > 0) ||
        (kegiatan.status === "fulfilled" && kegiatan.value.length > 0)
    ) {
        document.dispatchEvent(new Event("sanity-content-updated"));
    }
}

muatKontenSanity();
