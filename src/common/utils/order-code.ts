export const generateOrderCode = (): string => {
  const now = new Date();
  const pad = (n: number, l = 2) => String(n).padStart(l, '0');
  return `DH${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
};
