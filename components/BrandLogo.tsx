import { BRAND_LOGO_SRC } from "@/lib/site-data";

interface BrandLogoProps {
  variant: "header" | "footer";
}

export function BrandLogo({ variant }: BrandLogoProps) {
  const isFooter = variant === "footer";

  return (
    <span className="inline-flex min-w-0 items-center gap-2.5 sm:gap-3.5">
      <span
        className={`crest-frame ${
          isFooter
            ? "[--crest-h:68px]"
            : "[--crest-h:48px] sm:[--crest-h:54px] lg:[--crest-h:66px]"
        }`}
      >
        <img
          src={BRAND_LOGO_SRC}
          alt="Royal Lawrence Veterinary Clinic crest"
          decoding="async"
        />
      </span>
      <span className="flex min-w-0 flex-col justify-center">
        <span
          className={`border-b-[1.5px] border-gold pb-[5px] font-heading font-semibold leading-none tracking-[0.015em] sm:pb-[6px] ${
            isFooter
              ? "text-[28px] text-ivory"
              : "whitespace-nowrap text-[clamp(16px,5vw,22px)] text-navy sm:text-[24px] lg:text-[29px]"
          }`}
        >
          Royal Lawrence
        </span>
        <span
          className={`mt-[5px] whitespace-nowrap font-sans font-bold uppercase leading-none sm:mt-[6px] ${
            isFooter
              ? "text-[11.5px] tracking-[0.2em] text-gold"
              : "text-[10px] tracking-[0.14em] text-navy sm:text-[10.5px] sm:tracking-[0.16em] lg:text-[11.5px] lg:tracking-[0.2em]"
          }`}
        >
          Veterinary Clinic
        </span>
      </span>
    </span>
  );
}
