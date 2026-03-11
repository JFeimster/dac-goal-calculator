import Image from "next/image";

type Variant = "dac" | "bb-dark" | "bb-light";

interface BrandLogoProps {
  small?: boolean;
  variant?: Variant;
}

export default function BrandLogo({
  small = false,
  variant = "dac",
}: BrandLogoProps) {
  const config = {
    dac: {
      src: "/dac-broker-logo-blue.png",
      alt: "David Allen Capital, Inc. Independent Broker logo",
      width: small ? 170 : 210,
      height: small ? 110 : 132,
    },
    "bb-dark": {
      src: "/bb-broker-black.png",
      alt: "BankBreezy Independent Broker logo",
      width: small ? 170 : 220,
      height: small ? 68 : 88,
    },
    "bb-light": {
      src: "/bb-broker-white.png",
      alt: "BankBreezy Independent Broker logo",
      width: small ? 170 : 220,
      height: small ? 68 : 88,
    },
  }[variant];

  return (
    <div
      style={{
        position: "relative",
        width: config.width,
        height: config.height,
        flex: "0 0 auto",
      }}
      aria-label={config.alt}
    >
      <Image
        src={config.src}
        alt={config.alt}
        fill
        priority
        style={{ objectFit: "contain" }}
      />
    </div>
  );
}