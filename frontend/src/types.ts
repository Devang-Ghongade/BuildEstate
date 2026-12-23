export interface Property {
  _id: string;
  title: string;
  address: string;
  city: string;
  locality: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  area: number;
  propertyType: string;
  status: string;
  approvalStatus?: "pending" | "approved" | "rejected";
  featured: boolean;
  description: string;
  image: string;
  images: string[];
  amenities: string[];
  listedBy: string;
}

export interface Inquiry {
  _id: string;
  propertyId: string;
  type: "contact" | "viewing";
  name: string;
  email: string;
  phone: string;
  message: string;
  status: "new" | "contacted" | "closed";
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
}
