const pages = ["browse", "feed", "create-post"];
const authPages = ["login", "register", "settings"];

const sidebarLinks = document.querySelectorAll(".sidebar a");
const profileMenu = document.getElementById("profile-menu");

const basePath = "/M01088472";
const defaultPage = "browse";
let lastPage = defaultPage;

function routePath(page) {
    if (page === defaultPage) return basePath;
    return `${basePath}/${page}`;
}

function currentPage() {
    let path = "";

    // Check if the URL starts with the basePath
    if (location.pathname.startsWith(`${basePath}/`)) {
        // Cut off the basePath from the start
        let withoutBase = location.pathname.slice(basePath.length + 1);

        // Remove any trailing slashes at the end
        path = withoutBase.replace(/\/+$/, "");
    }

    // If page name matches, return it; otherwise, fall back to the default page
    return path !== "" ? path : defaultPage;
}

function showPage() {
    let current = currentPage();
    const isAuth = authPages.includes(current);

    if (!isAuth) {
        if (!pages.includes(current)) {
            current = defaultPage;
            history.replaceState(null, "", routePath(defaultPage));
        }
        lastPage = current;
    }

    // Page content: auth dialogs leave the last real page showing
    for (const id of pages) {
        const page = document.getElementById(id);
        if (page) page.classList.toggle("hidden", id !== lastPage);
    }

    // Dialogs: open the matching one, close the rest
    for (const id of authPages) {
        const dialog = document.getElementById(id);
        const shouldOpen = id === current;
        if (shouldOpen && !dialog.open) {
            if (profileMenu.matches(":popover-open")) profileMenu.hidePopover();
            dialog.showModal();
        }
        if (!shouldOpen && dialog.open) dialog.close();
    }

    for (const link of sidebarLinks) {
        const isCurrent = link.pathname === routePath(lastPage);
        link.classList.toggle("active", isCurrent);
    }
}

for (const id of authPages) {
    const dialog = document.getElementById(id);

    dialog.addEventListener("close", () => {
        if (currentPage() === id) {
            history.replaceState(null, "", routePath(lastPage));
            showPage();
        }
    });

    dialog.addEventListener("click", (e) => {
        if (e.target === dialog) dialog.close();
    });
}

document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey) return;

    const link = event.target instanceof Element ? event.target.closest("a") : null;
    if (!link || link.target || link.origin !== location.origin ||
        (link.pathname !== basePath && !link.pathname.startsWith(`${basePath}/`))) return;

    event.preventDefault();
    history.pushState(null, "", link.pathname);
    showPage();
});

window.addEventListener("popstate", showPage);
window.navigateToRoute = (page) => {
    history.pushState(null, "", routePath(page));
    showPage();
};

// Run once on page load
showPage();