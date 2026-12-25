declare module "virtual:play-files" {
  const files: Record<string, { url: string; size: number; sent: number }>;
  export default files;
}
