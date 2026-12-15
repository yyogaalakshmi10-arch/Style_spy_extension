
const scanBtn = document.getElementById("scanBtn");
const statusText = document.getElementById("status");
const colorsBox = document.getElementById("colors");
const fontsBox = document.getElementById("fonts");
const savedKitsBox = document.getElementById("savedKits");

let currentKit = {
    colors: [],
    fonts: []
};

async function getSavedKits() {
    const result = await chrome.storage.local.get("styleKits");
    return result.styleKits || [];
}

async function scanCurrentWebsite() {
    try {
        const [tab] = await chrome.tabs.query({
            active: true,
            currentWindow: true
        });

        const result = await chrome.tabs.sendMessage(
            tab.id,
            { action: "SCAN_WEBSITE" }
        );

        if (!result) throw new Error("No scan results received.");

        currentKit = result;

        displayColors(result.colors);
        displayFonts(result.fonts);

        statusText.textContent = "Website scanned successfully!";
    } catch (error) {
        statusText.textContent =
            "Cannot scan this page. Open a normal website and try again.";
    }
}

function displayColors(colors) {
    colorsBox.innerHTML = "";

    if (!colors.length) {
        colorsBox.innerHTML = '<p class="empty">No colours found.</p>';
        return;
    }

    colors.forEach(item => {
        const div = document.createElement("div");
        div.className = "color-item";
        div.title = "Click to copy " + item.color;

        const swatch = document.createElement("div");
        swatch.className = "swatch";
        swatch.style.backgroundColor = item.color;

        const label = document.createElement("div");
        label.textContent = item.color;

        div.append(swatch, label);

        div.addEventListener("click", async () => {
            await navigator.clipboard.writeText(item.color);
            statusText.textContent = item.color + " copied!";
        });

        colorsBox.appendChild(div);
    });
}

function displayFonts(fonts) {
    fontsBox.innerHTML = "";

    if (!fonts.length) {
        fontsBox.innerHTML = '<p class="empty">No fonts found.</p>';
        return;
    }

    fonts.forEach(font => {
        const div = document.createElement("div");
        div.className = "font-item";
        div.style.fontFamily = font.family;

        const name = document.createElement("strong");
        name.textContent = font.family;

        const details = document.createElement("span");
        details.textContent =
            `${font.size} · Weight ${font.weight} · Used ${font.count} times`;

        div.append(name, details);

        div.addEventListener("click", async () => {
            await navigator.clipboard.writeText(
                `font-family: ${font.family}; font-size: ${font.size}; font-weight: ${font.weight};`
            );

            statusText.textContent = "Font details copied!";
        });

        fontsBox.appendChild(div);
    });
}

async function saveKit() {
    const name = document.getElementById("kitName").value.trim();

    if (!name) {
        statusText.textContent = "Enter a design kit name first.";
        return;
    }

    if (!currentKit.colors.length && !currentKit.fonts.length) {
        statusText.textContent = "Scan a website first.";
        return;
    }

    const kits = await getSavedKits();

    kits.push({
        name,
        date: new Date().toISOString(),
        colors: currentKit.colors,
        fonts: currentKit.fonts
    });

    await chrome.storage.local.set({ styleKits: kits });

    document.getElementById("kitName").value = "";
    statusText.textContent = "Design kit saved!";
    displaySavedKits();
}

async function displaySavedKits() {
    const kits = await getSavedKits();
    savedKitsBox.innerHTML = "";

    kits.forEach((kit, index) => {
        const div = document.createElement("div");
        div.className = "kit-item";

        const name = document.createElement("strong");
        name.textContent = kit.name;

        const exportButton = document.createElement("button");
        exportButton.textContent = "Export this kit";

        exportButton.addEventListener("click", () => {
            exportCSS(kit);
        });

        div.append(name, exportButton);
        savedKitsBox.appendChild(div);
    });
}

function exportCSS(kit) {
    let css = ":root {\n";

    kit.colors.forEach((item, index) => {
        css += `  --color-${index + 1}: ${item.color};\n`;
    });

    kit.fonts.forEach((font, index) => {
        css += `  --font-${index + 1}: ${font.family};\n`;
        css += `  --font-size-${index + 1}: ${font.size};\n`;
        css += `  --font-weight-${index + 1}: ${font.weight};\n`;
    });

    css += "}\n";

    const blob = new Blob([css], { type: "text/css" });
    const url = URL.createObjectURL(blob);

    chrome.downloads.download({
        url,
        filename: `${kit.name.replace(/[^a-z0-9_-]/gi, "_")}.css`,
        saveAs: true
    });
}

scanBtn.addEventListener("click", scanCurrentWebsite);

document.getElementById("saveKitBtn")
    .addEventListener("click", saveKit);

document.getElementById("exportBtn")
    .addEventListener("click", () => {
        if (!currentKit.colors.length && !currentKit.fonts.length) {
            statusText.textContent = "Scan a website first.";
            return;
        }

        exportCSS(currentKit);
    });

displaySavedKits();
