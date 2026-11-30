// File parsing is done by the demo dispatcher; multer just passes through.
const multer: any = () => ({ single: () => (_req: any, _res: any, next: any) => next() });
multer.memoryStorage = () => ({});
export default multer;
