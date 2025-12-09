export type TokenRecord = {
token: string;
userId?: string | null;
createdAt?: string;
};


// Example: normalize token
export function sanitizeToken(token: string) {
return token?.trim();
}