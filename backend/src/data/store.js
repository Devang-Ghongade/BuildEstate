import Property from "../models/Property.js";
import User from "../models/User.js";
import Inquiry from "../models/Inquiry.js";
import { getDemoUserById } from "./demoUsers.js";
import { seedProperties } from "./seedProperties.js";

const memoryProperties = seedProperties.map((property) => ({ ...property, approvalStatus: "approved" }));
const memoryInquiries = [];

export function isMongoReady() {
  return Property.db.readyState === 1;
}

export async function listProperties(filters = {}, includePending = false) {
  if (isMongoReady()) {
    const query = {};
    const conditions = [];
    if (!includePending) conditions.push({ $or: [{ approvalStatus: "approved" }, { approvalStatus: { $exists: false } }] });
    if (filters.city) {
      const location = new RegExp(escapeRegex(filters.city), "i");
      conditions.push({ $or: [{ city: location }, { locality: location }] });
    }
    if (conditions.length) query.$and = conditions;
    if (filters.type) query.propertyType = filters.type;
    if (filters.bedrooms) query.bedrooms = { $gte: Number(filters.bedrooms) };
    if (filters.minPrice || filters.maxPrice) {
      query.price = {};
      if (filters.minPrice) query.price.$gte = Number(filters.minPrice);
      if (filters.maxPrice) query.price.$lte = Number(filters.maxPrice);
    }
    if (filters.search) query.$text = { $search: filters.search };
    const total = await Property.countDocuments(query);
    let result = Property.find(query);
    if (filters.sort === "price-asc") result = result.sort({ price: 1 });
    else if (filters.sort === "price-desc") result = result.sort({ price: -1 });
    else result = result.sort({ createdAt: -1 });
    const page = Number(filters.page) || 1;
    const pageSize = Number(filters.pageSize) || 24;
    const properties = await result.skip((page - 1) * pageSize).limit(pageSize).lean();
    return { properties, total, page, pageSize };
  }
  let properties = [...memoryProperties];
  if (!includePending) properties = properties.filter((p) => p.approvalStatus === "approved" || !p.approvalStatus);
  if (filters.city) properties = properties.filter((p) => `${p.city} ${p.locality}`.toLowerCase().includes(filters.city.toLowerCase()));
  if (filters.type) properties = properties.filter((p) => p.propertyType === filters.type);
  if (filters.bedrooms) properties = properties.filter((p) => p.bedrooms >= Number(filters.bedrooms));
  if (filters.minPrice) properties = properties.filter((p) => p.price >= Number(filters.minPrice));
  if (filters.maxPrice) properties = properties.filter((p) => p.price <= Number(filters.maxPrice));
  if (filters.search) properties = properties.filter((p) => `${p.title} ${p.address} ${p.city} ${p.locality}`.toLowerCase().includes(filters.search.toLowerCase()));
  if (filters.sort === "price-asc") properties.sort((a, b) => a.price - b.price);
  else if (filters.sort === "price-desc") properties.sort((a, b) => b.price - a.price);
  const total = properties.length;
  const page = Number(filters.page) || 1;
  const pageSize = Number(filters.pageSize) || 24;
  properties = properties.slice((page - 1) * pageSize, page * pageSize);
  return { properties, total, page, pageSize };
}

export async function getProperty(id, includePending = false) {
  const property = isMongoReady()
    ? await Property.findById(id).lean()
    : memoryProperties.find((item) => item._id === id) || null;
  if (!property || (!includePending && property.approvalStatus && property.approvalStatus !== "approved")) return null;
  return property;
}

export async function createProperty(data, user) {
  const property = { ...data, listedBy: user.name, owner: user.id, approvalStatus: "pending" };
  if (isMongoReady()) return Property.create(property);
  const saved = { ...property, _id: `prop-${Date.now()}`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), featured: false };
  memoryProperties.unshift(saved);
  return saved;
}

export async function updateProperty(id, data, user, admin = false) {
  const changes = admin ? data : { ...data, approvalStatus: "pending" };
  if (isMongoReady()) {
    const filter = admin ? { _id: id } : { _id: id, owner: user.id };
    return Property.findOneAndUpdate(filter, { $set: changes }, { new: true, runValidators: true }).lean();
  }
  const property = memoryProperties.find((item) => item._id === id && (admin || item.owner === user.id));
  if (!property) return null;
  Object.assign(property, changes, { updatedAt: new Date().toISOString() });
  return property;
}

export async function updateApprovalStatus(id, approvalStatus) {
  if (isMongoReady()) {
    return Property.findByIdAndUpdate(id, { $set: { approvalStatus } }, { new: true, runValidators: true }).lean();
  }
  const property = memoryProperties.find((item) => item._id === id);
  if (!property) return null;
  property.approvalStatus = approvalStatus;
  property.updatedAt = new Date().toISOString();
  return property;
}

export async function getUserProperties(user) {
  if (isMongoReady()) return Property.find({ owner: user.id }).sort({ createdAt: -1 }).lean();
  return memoryProperties.filter((property) => property.owner === user.id);
}

export async function deleteProperty(id, user, admin = false) {
  if (isMongoReady()) {
    const filter = admin ? { _id: id } : { _id: id, owner: user.id };
    const result = await Property.findOneAndDelete(filter);
    return Boolean(result);
  }
  const index = memoryProperties.findIndex((property) => property._id === id && (admin || property.owner === user.id));
  if (index < 0) return false;
  memoryProperties.splice(index, 1);
  return true;
}

export async function saveFavorite(user, propertyId, saved) {
  if (!await getProperty(propertyId)) return false;
  if (isMongoReady()) {
    const update = saved ? { $addToSet: { savedProperties: propertyId } } : { $pull: { savedProperties: propertyId } };
    const result = await User.updateOne({ _id: user.id }, update);
    return result.matchedCount > 0;
  }
  const demoUser = getDemoUserById(user.id);
  if (!demoUser) return false;
  demoUser.savedProperties = saved
    ? [...new Set([...demoUser.savedProperties, propertyId])]
    : demoUser.savedProperties.filter((id) => id !== propertyId);
  return true;
}

export async function getSavedProperties(user) {
  let ids;
  if (isMongoReady()) {
    const profile = await User.findById(user.id).select("savedProperties").lean();
    ids = profile?.savedProperties || [];
  } else {
    ids = getDemoUserById(user.id)?.savedProperties || [];
  }
  if (!ids.length) return [];
  if (isMongoReady()) {
    return Property.find({
      _id: { $in: ids },
      $or: [{ approvalStatus: "approved" }, { approvalStatus: { $exists: false } }]
    }).lean();
  }
  return memoryProperties.filter((property) => ids.includes(property._id) && property.approvalStatus === "approved");
}

export async function createInquiry(data, user = null) {
  const inquiry = { ...data, userId: isMongoReady() ? user?.id || null : null };
  if (isMongoReady()) return Inquiry.create(inquiry);
  const saved = { ...inquiry, _id: `inq-${Date.now()}`, status: "new", createdAt: new Date().toISOString() };
  memoryInquiries.unshift(saved);
  return saved;
}

export async function listInquiries() {
  if (isMongoReady()) return Inquiry.find().sort({ createdAt: -1 }).limit(200).lean();
  return [...memoryInquiries];
}

export async function updateInquiryStatus(id, status) {
  if (isMongoReady()) {
    return Inquiry.findByIdAndUpdate(id, { $set: { status } }, { new: true, runValidators: true }).lean();
  }
  const inquiry = memoryInquiries.find((item) => item._id === id);
  if (!inquiry) return null;
  inquiry.status = status;
  return inquiry;
}

export async function getDashboardSummary() {
  if (isMongoReady()) {
    const [totalListings, forSale, cities, newThisMonth] = await Promise.all([
      Property.countDocuments(),
      Property.countDocuments({ status: "For sale" }),
      Property.distinct("city"),
      Property.countDocuments({ createdAt: { $gte: new Date(Date.now() - 30 * 86400000) } })
    ]);
    return { totalListings, forSale, cities: cities.length, newThisMonth };
  }
  const properties = memoryProperties;
  return {
    totalListings: properties.length,
    forSale: properties.filter((p) => p.status === "For sale").length,
    cities: new Set(properties.map((p) => p.city)).size,
    newThisMonth: properties.filter((p) => new Date(p.createdAt) > new Date(Date.now() - 30 * 86400000)).length
  };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
