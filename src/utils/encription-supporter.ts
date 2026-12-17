export const encryptId = (id: string): string => {
  return encodeURIComponent(btoa(id));
};

export const decryptId = (encryptedId: string): string => {
  try {
    return atob(decodeURIComponent(encryptedId));
  } catch (error) {
    throw new Error("Invalid encrypted ID");
  }
};