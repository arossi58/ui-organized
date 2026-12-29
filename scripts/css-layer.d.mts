export declare const CSS_LAYER: "ui-organized";
export declare function isLayered(css: string): boolean;
export declare function wrapInLayer(css: string, file?: string): string;
export declare function layerFile(path: string): Promise<void>;
export declare function unlayer(css: string): string;
