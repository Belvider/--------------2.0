import Image from "next/image";
import { getProductImageFrame } from "@/lib/product-image-frames";
import styles from "./ModuleViewer.module.css";

export function CatalogPhoto({ src, alt, priority }: { src: string; alt: string; priority?: boolean }) {
  const imageFrame = getProductImageFrame(src);
  const image = (
    <Image
      src={src}
      alt={alt}
      priority={priority}
      width={imageFrame?.naturalWidth ?? 560}
      height={imageFrame?.naturalHeight ?? 560}
      data-lesson-photo={src}
      sizes="(max-width: 680px) 88vw, 560px"
      unoptimized={!src.startsWith("/materials/")}
      className={imageFrame ? styles.framedProductImage : styles.productImage}
      style={imageFrame ? {
        width: `${imageFrame.naturalWidth / imageFrame.width * 100}%`,
        height: "auto",
        left: `${-imageFrame.x / imageFrame.width * 100}%`,
        top: `${-imageFrame.y / imageFrame.height * 100}%`
      } : undefined}
    />
  );
  if (!imageFrame) return image;
  return (
    <span className={styles.productImageViewport} style={{
      aspectRatio: `${imageFrame.width} / ${imageFrame.height}`,
      width: `min(100%, calc(var(--product-image-height) * ${imageFrame.width / imageFrame.height}))`
    }}>
      {image}
    </span>
  );
}
