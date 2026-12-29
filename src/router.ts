export interface RouteMap {
  projectDetail?: (slug: string) => void;
  notFound?: (badPath: string) => void;
  [path: `/${string}`]: (() => void) | undefined;
}

function getCurrentPath(): string {
  const rawHash = globalThis.location.hash;

  if (!rawHash || rawHash === "#" || rawHash === "#/") {
    return "/";
  }

  return rawHash.slice(1);
}

export function navigate(path: string): void {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  globalThis.location.hash = normalized;
}

export function initRouter(routes: RouteMap): void {
  function handleRouteChange(): void {
    const path = getCurrentPath();

    if (path.startsWith("/projects/")) {
      const slug = path.slice("/projects/".length).trim();

      if (slug && typeof routes.projectDetail === "function") {
        routes.projectDetail(slug);
        return;
      }
    }

    if (path.startsWith("/") && Object.hasOwn(routes, path)) {
      const handler = routes[path as `/${string}`];
      if (typeof handler === "function") {
        handler();
        return;
      }
    }

    if (typeof routes.notFound === "function") {
      routes.notFound(path);
    }
  }

  globalThis.addEventListener("hashchange", handleRouteChange);

  // Run immediately on initial page load so deep links render right away.
  handleRouteChange();
}
