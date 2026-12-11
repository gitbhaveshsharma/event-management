import { customAlphabet } from "nanoid";
const createCode = customAlphabet("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 8);
export const generateRegistrationId = () => `REG-${createCode()}`;
