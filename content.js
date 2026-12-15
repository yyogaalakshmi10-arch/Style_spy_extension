
function scanWebsite() {
    const colorCounts = {};
    const fontCounts = {};

    const elements = document.querySelectorAll("body *");

    elements.forEach(element => {
        const style = getComputedStyle(element);

        // Collect background and text colours
        const colors = [
            style.backgroundColor,
            style.color,
            style.borderColor
        ];

        colors.forEach(color => {
            if (
                color &&
                color !== "rgba(0, 0, 0, 0)" &&
                color !== "transparent"
            ) {
                colorCounts[color] = (colorCounts[color] || 0) + 1;
            }
        });

        // Collect font information
        if (element.children.length === 0 && element.innerText?.trim()) {
            const key = [
                style.fontFamily,
                style.fontSize,
                style.fontWeight
            ].join("|");

            fontCounts[key] = (fontCounts[key] || 0) + 1;
        }
    });

    const sortedColors = Object.entries(colorCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([color, count]) => ({ color, count }));

    const sortedFonts = Object.entries(fontCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12)
        .map(([key, count]) => {
            const [family, size, weight] = key.split("|");

            return { family, size, weight, count };
        });

    return {
        colors: sortedColors,
        fonts: sortedFonts
    };
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "SCAN_WEBSITE") {
        sendResponse(scanWebsite());
    }
});
