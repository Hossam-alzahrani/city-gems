const WIKIDATA_API =
    "https://www.wikidata.org/w/api.php";

const COMMONS_API =
    "https://commons.wikimedia.org/w/api.php";

const WIKIMEDIA_SIZES = [
    20, 40, 60, 120, 250, 330,
    500, 960, 1280, 1920, 3840
];

// Reusable Wikimedia API request
async function wikiRequest(endpoint, params) {
    const url = new URL(endpoint);

    url.searchParams.set("format", "json");
    url.searchParams.set("origin", "*");

    Object.entries(params).forEach(([key, value]) => {
        url.searchParams.set(key, value);
    });

    const response = await fetch(url, {
        signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
        throw new Error(
            `Wikimedia API error: ${response.status}`
        );
    }

    const data = await response.json();

    if (data.error) {
        throw new Error(data.error.info);
    }

    return data;
}

// Allow optional services to fail without breaking the page
async function safeRequest(callback, fallback = null) {
    try {
        return await callback();
    } catch (error) {
        console.warn("Wikimedia request failed:", error);
        return fallback;
    }
}

// Accept only secure web URLs
function safeUrl(value) {
    try {
        const url = new URL(value);

        return url.protocol === "https:"
            ? url.toString()
            : null;
    } catch {
        return null;
    }
}

// Convert metadata containing HTML into plain text
function plainText(value) {
    if (!value) return "";

    const document = new DOMParser().parseFromString(
        value,
        "text/html"
    );

    return document.body.textContent.trim();
}

// Correct unsupported Wikimedia thumbnail sizes
export function normalizeImageUrl(imageUrl) {
    const validUrl = safeUrl(imageUrl);

    if (!validUrl) return null;

    const url = new URL(validUrl);

    if (
        url.hostname !== "upload.wikimedia.org" ||
        !url.pathname.includes("/thumb/")
    ) {
        return validUrl;
    }

    const match = url.pathname.match(
        /\/(\d+)px-[^/]+$/
    );

    if (!match) return validUrl;

    const currentSize = Number(match[1]);

    const supportedSize =
        WIKIMEDIA_SIZES.find(
            (size) => size >= currentSize
        ) || WIKIMEDIA_SIZES.at(-1);

    url.pathname = url.pathname.replace(
        /\/\d+px-(?=[^/]+$)/,
        `/${supportedSize}px-`
    );

    return url.toString();
}

// Extract a Commons filename from a Wikimedia URL
function getFilenameFromUrl(imageUrl) {
    try {
        const url = new URL(imageUrl);

        if (
            url.hostname === "commons.wikimedia.org" &&
            url.pathname.startsWith("/wiki/File:")
        ) {
            return decodeURIComponent(
                url.pathname.substring(11)
            );
        }

        if (
            url.hostname === "upload.wikimedia.org" &&
            url.pathname.includes("/wikipedia/commons/")
        ) {
            const parts = url.pathname.split("/");

            const filename = url.pathname.includes("/thumb/")
                ? parts.at(-2)
                : parts.at(-1);

            return decodeURIComponent(filename);
        }

        return null;

    } catch {
        return null;
    }
}

// Retrieve Wikidata entity information
export async function getWikidataInfo(wikidataId) {
    if (!/^Q\d+$/.test(wikidataId || "")) {
        return null;
    }

    return await safeRequest(async () => {
        const data = await wikiRequest(WIKIDATA_API, {
            action: "wbgetentities",
            ids: wikidataId,
            props: "descriptions|claims|sitelinks/urls",
            languages: "en",
            sitefilter: "enwiki|commonswiki",
            redirects: "yes"
        });

        const entity = Object.values(
            data.entities || {}
        )[0];

        if (!entity || entity.missing !== undefined) {
            return null;
        }

        function getClaimValues(property) {
            return (entity.claims?.[property] || [])
                .filter(
                    (claim) => claim.rank !== "deprecated"
                )
                .sort(
                    (a, b) =>
                        Number(b.rank === "preferred") -
                        Number(a.rank === "preferred")
                )
                .map(
                    (claim) =>
                        claim.mainsnak?.datavalue?.value
                )
                .filter(
                    (value) => typeof value === "string"
                );
        }

        const commonsTitle =
            entity.sitelinks?.commonswiki?.title;

        const commonsCategory =
            getClaimValues("P373")[0] ||
            (
                commonsTitle?.startsWith("Category:")
                    ? commonsTitle.substring(9)
                    : null
            );

        return {
            id: entity.id || wikidataId,

            description:
                entity.descriptions?.en?.value || "",

            images: getClaimValues("P18").slice(0, 3),

            commonsCategory,

            wikipediaUrl:
                safeUrl(entity.sitelinks?.enwiki?.url),

            sourceUrl:
                `https://www.wikidata.org/wiki/${entity.id || wikidataId}`
        };
    });
}

// Retrieve Wikipedia description and article image
export async function getWikipediaInfo(wikipediaUrl) {
    if (!wikipediaUrl) return null;

    return await safeRequest(async () => {
        const articleUrl = new URL(wikipediaUrl);

        if (
            !articleUrl.hostname.endsWith(".wikipedia.org") ||
            !articleUrl.pathname.startsWith("/wiki/")
        ) {
            return null;
        }

        const articleTitle = decodeURIComponent(
            articleUrl.pathname.substring(6)
        );

        const data = await wikiRequest(
            `https://${articleUrl.hostname}/w/api.php`,
            {
                action: "query",
                titles: articleTitle,
                prop: "extracts|pageimages|info",
                inprop: "url",
                exintro: "1",
                explaintext: "1",
                piprop: "thumbnail|name",
                pithumbsize: "960",
                redirects: "1"
            }
        );

        const page = Object.values(
            data.query?.pages || {}
        )[0];

        if (!page || page.missing !== undefined) {
            return null;
        }

        return {
            description: page.extract?.trim() || "",

            imageUrl: normalizeImageUrl(
                page.thumbnail?.source
            ),

            filename: page.pageimage || null,

            sourceUrl:
                safeUrl(page.fullurl) ||
                safeUrl(wikipediaUrl)
        };
    });
}

// Convert Commons API image information into our format
function parseCommonsImage(page) {
    const info = page.imageinfo?.[0];

    if (!info) return null;

    // Only accept supported photograph formats
    const supportedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!supportedTypes.includes(info.mime)) {
        return null;
    }

    const metadata = info.extmetadata || {};

    const imageUrl =
        safeUrl(info.thumburl) ||
        safeUrl(info.url);

    if (!imageUrl) return null;

    const license = plainText(
        metadata.LicenseShortName?.value
    );

    const licenseUrl = safeUrl(
        metadata.LicenseUrl?.value
    );

    // Only display images with identifiable reuse terms
    const reusable =
        /^(CC BY(?:-SA)?(?:\s|$)|CC0(?:\s|$)|Public domain$)/i
            .test(license);

    if (!reusable) return null;

    return {
        url: imageUrl,

        filename: page.title?.replace(/^File:/, ""),

        author:
            plainText(metadata.Artist?.value) ||
            "Unknown author",

        credit: plainText(metadata.Credit?.value),

        license,

        licenseUrl,

        sourceUrl: safeUrl(info.descriptionurl),

        originalUrl: safeUrl(info.url)
    };
}

// Common parameters for Commons image metadata
const IMAGE_INFO_PARAMS = {
    prop: "imageinfo",
    iiprop: "url|mime|size|extmetadata",
    iiurlwidth: "960",
    iiextmetadatalanguage: "en",
    iiextmetadatafilter:
        "Artist|Credit|LicenseShortName|LicenseUrl"
};

// Retrieve Commons images using exact filenames
export async function getCommonsImages(filenames) {
    const titles = [...new Set(
        filenames
            .filter(Boolean)
            .map(
                (name) =>
                    `File:${name.replace(/^File:/, "")}`
            )
    )].slice(0, 10);

    if (titles.length === 0) return [];

    return await safeRequest(async () => {
        const data = await wikiRequest(COMMONS_API, {
            action: "query",
            titles: titles.join("|"),
            redirects: "1",
            ...IMAGE_INFO_PARAMS
        });

        return Object.values(data.query?.pages || {})
            .map(parseCommonsImage)
            .filter(Boolean);

    }, []);
}

// Retrieve additional images from a known Commons category
export async function getCommonsCategoryImages(category) {
    if (!category) return [];

    return await safeRequest(async () => {
        const data = await wikiRequest(COMMONS_API, {
            action: "query",
            generator: "categorymembers",
            gcmtitle:
                `Category:${category.replace(/^Category:/, "")}`,
            gcmtype: "file",
            gcmnamespace: "6",
            gcmlimit: "5",
            ...IMAGE_INFO_PARAMS
        });

        return Object.values(data.query?.pages || {})
            .map(parseCommonsImage)
            .filter(Boolean);

    }, []);
}

// Remove duplicate images
function uniqueImages(images) {
    const seen = new Set();

    return images.filter((image) => {
        const key = image.filename
            ? image.filename.replaceAll("_", " ").toLowerCase()
            : image.url;

        if (seen.has(key)) return false;

        seen.add(key);
        return true;
    });
}

const OSM_API = "https://api.openstreetmap.org/api/0.6";

// Retrieve the original OpenStreetMap record
async function getOpenStreetMapInfo(osmId) {
    const match = /^(node|way|relation)\/(\d+)$/
        .exec(osmId || "");

    if (!match) return null;

    return await safeRequest(async () => {
        const [, type, id] = match;

        const response = await fetch(
            `${OSM_API}/${type}/${id}.json`,
            {
                signal: AbortSignal.timeout(10000)
            }
        );

        if (!response.ok) return null;

        const data = await response.json();

        const element = data.elements?.find(
            (item) =>
                item.type === type &&
                String(item.id) === id
        );

        if (!element) return null;

        const tags = element.tags || {};

        const commons = tags.wikimedia_commons || "";

        let wikipediaUrl = null;

        const wikipediaTag = tags.wikipedia || "";

        if (wikipediaTag.startsWith("https://")) {
            wikipediaUrl = safeUrl(wikipediaTag);
        } else {
            const wikiMatch =
                /^([a-z-]+):(.+)$/.exec(wikipediaTag);

            if (wikiMatch) {
                const [, language, title] = wikiMatch;

                wikipediaUrl =
                    `https://${language}.wikipedia.org/wiki/` +
                    encodeURIComponent(
                        title.replaceAll(" ", "_")
                    );
            }
        }

        const filenames = [];

        if (commons.startsWith("File:")) {
            filenames.push(commons.substring(5));
        }

        const imageFilename =
            getFilenameFromUrl(tags.image);

        if (imageFilename) {
            filenames.push(imageFilename);
        }

        // Build a short factual description from known tags
        const facts = [];

        if (tags.entrance === "main") {
            facts.push("Main entrance.");
        }

        if (tags.ref) {
            facts.push(`Reference number: ${tags.ref}.`);
        }

        if (tags.foot === "yes") {
            facts.push("Pedestrian access permitted.");
        }

        if (tags.bicycle === "no") {
            facts.push("Bicycle access not permitted.");
        }

        if (tags.motor_vehicle === "no") {
            facts.push("Motor vehicle access not permitted.");
        }

        return {
            arabicName: tags["name:ar"] || "",
            wikidataId: tags.wikidata || null,
            wikipediaUrl,
            filenames,

            commonsCategory:
                commons.startsWith("Category:")
                    ? commons.substring(9)
                    : null,

            description:
                tags["description:en"] ||
                tags.description ||
                facts.join(" "),

            lat: element.lat,
            lon: element.lon,

            sourceUrl:
                `https://www.openstreetmap.org/${type}/${id}`
        };
    });
}

// Find reusable photographs near an attraction
async function getNearbyImages(lat, lon) {
    if (lat == null || lon == null) return [];

    lat = Number(lat);
    lon = Number(lon);

    if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lon) ||
        Math.abs(lat) > 90 ||
        Math.abs(lon) > 180
    ) {
        return [];
    }

    const radii = [100, 250, 500];

    for (const radius of radii) {
        const results = await safeRequest(async () => {
            const data = await wikiRequest(COMMONS_API, {
                action: "query",
                list: "geosearch",
                gscoord: `${lat}|${lon}`,
                gsradius: radius,
                gsnamespace: "6",
                gslimit: "20"
            });

            return data.query?.geosearch || [];

        }, null);

        // Avoid repeated requests if the service is unavailable
        if (results === null) return [];

        if (results.length === 0) continue;

        // Sort photographs by distance
        const candidates = [...results].sort(
            (a, b) => a.dist - b.dist
        );

        const nearbyImages = [];

        // Retrieve metadata in small batches
        for (
            let start = 0;
            start < candidates.length;
            start += 5
        ) {
            const batch = candidates.slice(
                start,
                start + 5
            );

            const images = await getCommonsImages(
                batch.map((item) => item.title)
            );

            for (const candidate of batch) {
                const filename = candidate.title
                    .replace(/^File:/, "")
                    .replaceAll("_", " ")
                    .toLowerCase();

                const image = images.find(
                    (item) =>
                        item.filename
                            ?.replaceAll("_", " ")
                            .toLowerCase() === filename
                );

                if (image) {
                    nearbyImages.push({
                        ...image,
                        nearby: true,
                        distance: candidate.dist
                    });
                }
            }

            if (nearbyImages.length >= 5) break;
        }

        if (nearbyImages.length > 0) {
            return uniqueImages(nearbyImages)
                .slice(0, 5);
        }
    }

    return [];
}

// Combine information from all supported data sources
export async function enrichPlace(place) {
    let osm = null;

    let [wikidata, wikipedia] = await Promise.all([
        getWikidataInfo(place.wikidata),
        getWikipediaInfo(place.wikipedia)
    ]);

    // Retrieve a Wikipedia article through Wikidata
    if (
        !wikipedia &&
        wikidata?.wikipediaUrl &&
        wikidata.wikipediaUrl !== place.wikipedia
    ) {
        wikipedia = await getWikipediaInfo(
            wikidata.wikipediaUrl
        );
    }

    // Collect known image filenames
    const filenames = [
        wikipedia?.filename,
        getFilenameFromUrl(wikipedia?.imageUrl),
        ...(wikidata?.images || []),
        getFilenameFromUrl(place.preview?.source),
        getFilenameFromUrl(place.image)
    ].filter(Boolean);

    let images = uniqueImages(
        await getCommonsImages(filenames)
    );

    // Search the associated Commons category
    if (
        images.length < 2 &&
        wikidata?.commonsCategory
    ) {
        images = uniqueImages([
            ...images,
            ...await getCommonsCategoryImages(
                wikidata.commonsCategory
            )
        ]);
    }

    // Retrieve OpenStreetMap data if information is missing
    const missingDescription = !(
        place.wikipedia_extracts?.text?.trim() ||
        place.info?.descr?.trim() ||
        wikipedia?.description ||
        wikidata?.description
    );

    if (
        images.length === 0 ||
        missingDescription
    ) {
        osm = await getOpenStreetMapInfo(place.osm);
    }

    if (osm) {
        // Recover additional Wikidata references
        if (
            !wikidata &&
            osm.wikidataId &&
            osm.wikidataId !== place.wikidata
        ) {
            wikidata = await getWikidataInfo(
                osm.wikidataId
            );
        }

        // Recover additional Wikipedia references
        const additionalWikipediaUrl =
            osm.wikipediaUrl ||
            wikidata?.wikipediaUrl;

        if (
            !wikipedia &&
            additionalWikipediaUrl &&
            additionalWikipediaUrl !== place.wikipedia
        ) {
            wikipedia = await getWikipediaInfo(
                additionalWikipediaUrl
            );
        }

        // Retrieve additional exact image references
        if (images.length === 0) {
            images = uniqueImages(
                await getCommonsImages([
                    ...osm.filenames,
                    wikipedia?.filename,
                    getFilenameFromUrl(
                        wikipedia?.imageUrl
                    ),
                    ...(wikidata?.images || [])
                ].filter(Boolean))
            );
        }

        // Search additional Commons categories
        if (images.length === 0) {
            const category =
                osm.commonsCategory ||
                wikidata?.commonsCategory;

            if (category) {
                images = uniqueImages(
                    await getCommonsCategoryImages(
                        category
                    )
                );
            }
        }
    }

    // Final image fallback: nearby photographs
    if (images.length === 0) {
        images = await getNearbyImages(
            osm?.lat ?? place.point?.lat,
            osm?.lon ?? place.point?.lon
        );
    }

    // Description fallback hierarchy
    let description = "";
    let descriptionSource = null;

    if (place.wikipedia_extracts?.text?.trim()) {
        description =
            place.wikipedia_extracts.text.trim();

        descriptionSource = {
            name: "Wikipedia via OpenTripMap",
            url: safeUrl(place.wikipedia)
        };

    } else if (wikipedia?.description) {
        description = wikipedia.description;

        descriptionSource = {
            name: "Wikipedia",
            url: wikipedia.sourceUrl
        };

    } else if (place.info?.descr?.trim()) {
        description = place.info.descr.trim();

        descriptionSource = {
            name: "OpenTripMap",
            url: "https://opentripmap.com/"
        };

    } else if (wikidata?.description) {
        description = wikidata.description;

        descriptionSource = {
            name: "Wikidata",
            url: wikidata.sourceUrl
        };

    } else if (osm?.description) {
        description = osm.description;

        descriptionSource = {
            name: "OpenStreetMap",
            url: osm.sourceUrl
        };
    }

    return {
        images: images.slice(0, 5),

        description,
        descriptionSource,

        arabicName: osm?.arabicName || "",

        osmUrl: osm?.sourceUrl || null,

        wikipediaUrl:
            wikipedia?.sourceUrl ||
            wikidata?.wikipediaUrl ||
            safeUrl(place.wikipedia),

        wikidataUrl:
            wikidata?.sourceUrl || null
    };
}
