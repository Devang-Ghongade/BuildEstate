import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const pageDetails: Array<[RegExp, string, string]> = [
  [/^\/$/, "BuildEstate — Find a place to belong", "Explore Indian homes with clear details, thoughtful search, and a calmer way to find your next place."],
  [/^\/properties$/, "Explore homes — BuildEstate", "Search homes across Indian cities by location, property type, bedrooms, and budget."],
  [/^\/properties\/[^/]+\/edit$/, "Manage a listing — BuildEstate", "Update the details for your BuildEstate property listing."],
  [/^\/properties\/[^/]+$/, "Home details — BuildEstate", "Explore property details, photos, amenities, and viewing requests."],
  [/^\/login$/, "Sign in — BuildEstate", "Sign in to manage your BuildEstate account, listings, and saved homes."],
  [/^\/register$/, "Create an account — BuildEstate", "Create a BuildEstate account to save homes and manage property listings."],
  [/^\/dashboard$/, "Your dashboard — BuildEstate", "Manage your listings and saved homes on BuildEstate."],
  [/^\/admin$/, "Marketplace management — BuildEstate", "Manage BuildEstate listings, approvals, and home-seeker inquiries."]
];

export default function RouteMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    const [, title, description] = pageDetails.find(([path]) => path.test(pathname)) || ["", "BuildEstate — Find a place to belong", "Explore homes across India with BuildEstate."];
    document.title = title;
    setMeta("description", description);
    setMeta("og:title", title, "property");
    setMeta("og:description", description, "property");
    setMeta("og:type", "website", "property");
    setMeta("og:url", new URL(pathname, window.location.origin).toString(), "property");
  }, [pathname]);

  return null;
}

function setMeta(key: string, value: string, property?: string) {
  const selector = property ? `meta[property="${key}"]` : `meta[name="${key}"]`;
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement("meta");
    if (property) element.setAttribute("property", key);
    else element.name = key;
    document.head.append(element);
  }
  element.content = value;
}
