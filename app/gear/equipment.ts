import type { CameraSettings } from "../photography";

// Match model names from EXIF and the photographer's optional Cloudinary labels.
export const equipment = {
  "nikon-d3200": { name: "Nikon D3200", camera: /^(?:nikon)*d3200(?:fullspectrum)?$/ },
  "sony-a7r-iii": { name: "Sony A7R III", camera: /^(?:sony)?(?:ilce7rm3a?|a7r(?:iii|3)a?)$/ },
  "sony-a7r-v": { name: "Sony A7R V", camera: /^(?:sony)?(?:ilce7rm5|a7r(?:v|5))$/ },
  "sony-a7r-vi": { name: "Sony A7R VI", camera: /^(?:sony)?(?:ilce7rm6|a7r(?:vi|6))$/ },
  "fuji-x100vi": { name: "Fujifilm X100VI", camera: /^(?:fuji(?:film)?)?x100vi$/ },
  "nikon-18-55": { name: "Nikon 18–55mm", lens: /^(?!.*(?:sony|canon|fuji)).*1855mm/ },
  "nikon-70-200": { name: "Nikon 70–200mm", lens: /^(?!.*(?:sony|canon|fuji|fe70)).*70200mm/ },
  "sony-28-70": { name: "Sony 28–70mm", lens: /^(?:sony)?(?:fe)?2870mm/ },
  "sony-24-105": { name: "Sony 24–105mm F4", lens: /^(?:sony)?(?:fe)?24105mm/ },
  "sony-35-gm": { name: "Sony 35mm GM", lens: /^(?:sony)?(?:fe)?35(?:mm)?(?:f?14)?gm/ },
  "sony-200-600": { name: "Sony 200–600mm G", lens: /^(?:sony)?(?:fe)?200600(?:mm)?(?:f?5663)?g?(?:oss)?$/ },
  "sony-20-g": { name: "Sony 20mm G", lens: /^(?:sony)?(?:fe)?20(?:mm)?(?:f?18)?g$/ },
  "kyoei-35": { name: "Kyoei 35mm", lens: /kyoei.*35mm/ },
};

export type GearSlug = keyof typeof equipment;
export type Equipment = (typeof equipment)[GearSlug];

export function getEquipment(slug: string): Equipment | undefined {
  return Object.hasOwn(equipment, slug) ? equipment[slug as GearSlug] : undefined;
}

export function matchesGear(item: Equipment, settings: CameraSettings) {
  const field = "camera" in item ? settings.camera : settings.lens;
  if (!field) return false;
  const model = field.toLowerCase().replace(/α|alpha/g, "a").replace(/\.0\b/g, "").replace(/[^a-z0-9]/g, "");
  return ("camera" in item ? item.camera : item.lens).test(model);
}
