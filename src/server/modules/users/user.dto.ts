import { UserDocument, UserRole } from './user.model.ts';

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatarInitial: string;
  avatarImage?: string;
  isEmailVerified: boolean;
  createdAt: string;
}

export function toUserDTO(doc: UserDocument): UserDTO {
  const cleanName = doc.name.trim() || 'User';
  return {
    id: doc._id.toString(),
    name: cleanName,
    email: doc.email,
    phone: doc.phone || '',
    role: doc.role,
    avatarInitial: cleanName.charAt(0).toUpperCase(),
    avatarImage: doc.avatarUrl || undefined,
    isEmailVerified: doc.isEmailVerified,
    createdAt: doc.createdAt.toISOString(),
  };
}
