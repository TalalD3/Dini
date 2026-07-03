import Image from "next/image";

export function DiniLogo({ size = 56 }: { size?: number }) {
  return (
    <div className="brand-mark" style={{ width: size, height: size }}>
      <Image src="/dini-logo.svg" alt="Dini logo" width={size} height={size} priority />
    </div>
  );
}
