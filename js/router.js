function getCurrentPath() {
  const rawHash = window.location.hash;

  if (!rawHash || rawHash === "#" || rawHash === "#/") {
    return "/";
  }

  return rawHash.slice(1);
}

export function navigate(path) {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  window.location.hash = normalized;
}


export function initRouter(routes) {
  function handleRouteChange() {
    const path = getCurrentPath();

    if (path.startsWith("/projects/")) {
      const slug = path.slice("/projects/".length).trim();

      if (slug && typeof routes.projectDetail === "function") {
        routes.projectDetail(slug);
        return;
      }
    }

    if (path.startsWith("/") && Object.hasOwn(routes, path) && typeof routes[path] === "function") {
      routes[path]();
      return;
    }

    if (typeof routes.notFound === "function") {
      routes.notFound(path);
    }
  }

  window.addEventListener("hashchange", handleRouteChange);

  // Run immediately on initial page load so deep links render right away.
  handleRouteChange();
}