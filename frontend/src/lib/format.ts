export function formatPrice(price: number) {
  if (price >= 10000000) {
    const crore = price / 10000000;
    return `₹${Number.isInteger(crore) ? crore : crore.toFixed(2).replace(/0+$/, "").replace(/\.$/, "")} Cr`;
  }
  if (price >= 100000) return `₹${(price / 100000).toFixed(0)} L`;
  return `₹${new Intl.NumberFormat("en-IN").format(price)}`;
}

export function formatPriceFull(price: number) {
  return `₹${new Intl.NumberFormat("en-IN").format(price)}`;
}
