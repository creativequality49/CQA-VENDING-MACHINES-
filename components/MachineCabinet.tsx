import type { CSSProperties, ReactNode } from "react";
import { brandColour, machineImage, readAppearance } from "@/lib/cqa-machine-appearance";
import styles from "./MachineCabinet.module.css";

type CabinetProps = {
  businessName: string;
  category?: string;
  description?: string | null;
  location?: string | null;
  title: string;
  logo?: string | null;
  banner?: string | null;
  customization?: Record<string, unknown> | null;
  status: "Preview" | "Demo" | "Published";
  children: ReactNode;
};

export default function MachineCabinet(props: CabinetProps) {
  const { customization, status } = props;
  const appearance = readAppearance(customization?.appearance);
  const accent = brandColour(customization?.primaryColor);
  const trim = brandColour(customization?.secondaryColor);
  const logo = machineImage(props.logo);
  const banner = machineImage(props.banner);
  const Heading = status === "Preview" ? "h2" : "h1";
  const style = {
    "--cabinet-accent": accent,
    "--cabinet-trim": trim,
    ...(accent && {
      "--machine-accent-rgb": [1, 3, 5].map((i) => parseInt(accent.slice(i, i + 2), 16)).join(","),
    }),
  } as CSSProperties;
  return (
    <section data-theme-art className={styles.cabinet} style={style}
      data-font={appearance.typography} data-glass={appearance.glass} data-finish={appearance.finish}
      data-compartments={appearance.compartments} data-buttons={appearance.buttons}
      aria-label={props.businessName + " vending machine"}>
      <header className={styles.brand}>
        {logo && <img className={styles.logo} src={logo} alt="" />}
        <div>
          {props.category && <small>{props.category}</small>}
          <Heading>{props.businessName}</Heading>
        </div>
        <span className={styles.status}>{status}</span>
      </header>
      <div className={styles.display}>
        {banner && <img className={styles.banner} src={banner} alt="" />}
        <div className={styles.intro}>
          <strong>{props.title}</strong>
          {props.description && <p>{props.description}</p>}
          {props.location && <small>{props.location}</small>}
        </div>
      </div>
      {props.children}
    </section>
  );
}
