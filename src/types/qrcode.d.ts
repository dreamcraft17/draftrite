// Sementara sampai `npm i qrcode` dijalankan (paket ini membawa tipe sendiri lewat @types/qrcode bila perlu).
declare module "qrcode" {
  export function toDataURL(text: string, opts?: { margin?: number; width?: number }): Promise<string>;
}
