import logo from "../assets/patches-head.png";

interface LogoProps {
  size?: number;
  className?: string;
}

/** The Privateer patches head. Decorative when paired with the wordmark. */
export function Logo({ size = 30, className }: LogoProps) {
  return (
    <img
      className={className ? `logo ${className}` : "logo"}
      src={logo}
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
    />
  );
}
