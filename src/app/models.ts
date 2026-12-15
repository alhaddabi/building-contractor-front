export interface UserProfile {
  id: number;
  fullName: string;
  username: string;
  email: string;
  role: 'USER' | 'ADMIN';
  createdAt: string;
}

export interface AuthResponse {
  message: string;
  user: UserProfile;
}

export interface RegisterPayload {
  fullName: string;
  username: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  usernameOrEmail: string;
  password: string;
}

export interface UpdateProfilePayload {
  userId: number;
  fullName: string;
  username: string;
  email: string;
  currentPassword: string;
  newPassword: string | null;
}

export interface PastWork {
  title: string;
  year: number;
  place: string;
  summary: string;
  image: string;
}

export type PostStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ContractorPost {
  id: number;
  slug: string;
  name: string;
  company: string;
  trade: string;
  city: string;
  phone: string;
  email: string;
  years: number;
  rating: number;
  reviews: number;
  license: string;
  about: string;
  cover: string;
  works: PastWork[];
  status: PostStatus;
  submittedByUserId: number | null;
  submittedByUsername: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Shape used by home / detail / shortlist cards. */
export interface Contractor {
  id: string;
  name: string;
  company: string;
  trade: string;
  city: string;
  phone: string;
  email: string;
  years: number;
  rating: number;
  reviews: number;
  license: string;
  about: string;
  cover: string;
  works: PastWork[];
}

export interface PostPayload {
  slug: string;
  name: string;
  company: string;
  trade: string;
  city: string;
  phone: string;
  email: string;
  years: number;
  rating: number;
  reviews: number;
  license: string;
  about: string;
  cover: string;
  works: PastWork[];
}

export interface AdminUserPayload {
  fullName: string;
  username: string;
  email: string;
  password: string | null;
  role: 'USER' | 'ADMIN';
}

export interface AppointmentBooking {
  id: number;
  postSlug: string;
  companyName: string | null;
  userId: number;
  username: string;
  date: string;
  startTime: string;
  endTime: string;
  createdAt: string;
}

export interface BookAppointmentPayload {
  postSlug: string;
  date: string;
  startTime: string;
  endTime: string;
}

export function postToContractor(post: ContractorPost): Contractor {
  return {
    id: post.slug,
    name: post.name,
    company: post.company,
    trade: post.trade,
    city: post.city,
    phone: post.phone,
    email: post.email,
    years: post.years,
    rating: post.rating,
    reviews: post.reviews,
    license: post.license,
    about: post.about,
    cover: post.cover,
    works: post.works ?? [],
  };
}
