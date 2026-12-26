"use client";
import { useId } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { ModuleId } from "@/lib/calc/constants";
import type { RawFields } from "@/lib/form-input";
import { dir } from "@/i18n/routing";

interface Label {
  name: string;
  text?: string;
  unit?: "m" | "cm" | "m2" | "m3" | "cm2";
  x: number;
  y: number;
}

function annotations(module: ModuleId, fields: RawFields): Label[] {
  const dimensions = fields.method === "dimensions";
  if (module === "concrete")
    return dimensions
      ? [
          { name: "length", x: 72, y: 12 },
          { name: "width", x: 27, y: 11 },
          { name: "height", text: "depth", x: 74, y: 88 },
        ]
      : [{ name: "volume", unit: "m3", x: 50, y: 11 }];
  if (module === "tiling")
    return [
      ...(dimensions
        ? [
            { name: "tileHeight", unit: "cm" as const, x: 25, y: 10 },
            { name: "tileWidth", unit: "cm" as const, x: 73, y: 10 },
          ]
        : [{ name: "tileArea", unit: "cm2" as const, x: 50, y: 10 }]),
      { name: "height", x: 15, y: 67 },
      { name: "width", x: 84, y: 67 },
      { name: "thickness", text: "bedThickness", unit: "cm", x: 50, y: 92 },
    ];
  const wall: Label[] =
    dimensions || module === "building"
      ? [
          { name: "height", x: 14, y: 49 },
          { name: "width", x: 54, y: 90 },
        ]
      : [{ name: "area", unit: "m2", x: 52, y: 91 }];
  if (module === "plastering")
    wall.push({ name: "thickness", text: "plasterThickness", unit: "cm", x: 72, y: 11 });
  return wall;
}

function Slab({ dots, direct }: { dots: string; direct: boolean }) {
  return (
    <>
      <path d="M65 149 213 91 371 147 228 214Z" fill="#37687b" opacity=".13" stroke="none" />
      <path d="M87 106 214 52 363 108 236 164Z" fill="#e6edeb" />
      <path d="M87 106 236 164V197L87 139Z" fill="#bcd0d5" />
      <path d="M236 164 363 108V141L236 197Z" fill="#8ca9b4" />
      <path d="M87 106 214 52 363 108V141L236 197 87 139Z" fill={dots} stroke="none" />
      {[
        [114, 104],
        [237, 151],
        [335, 108],
        [214, 65],
        [180, 129],
        [279, 134],
        [167, 84],
        [281, 91],
      ].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <ellipse rx="6" ry="2.6" fill="#688c98" stroke="none" />
          <path d="M-2 0V-23L2-24V0Z" fill="#92b0ba" />
          <path d="M-3-3 3-5m-6-4 6-2m-6-4 6-2m-6-4 6-2" strokeWidth="1" />
        </g>
      ))}
      <g className="leaders">
        {direct ? (
          <path d="M214 27V100m-4-5 4 6 4-6" data-for="volume" />
        ) : (
          <>
            <path
              d="M87 99 57 88M212 44 182 33M65 94 190 37M64 89l4 9m118-65 5 10"
              data-for="width"
            />
            <path
              d="M216 45 238 32M364 102 389 90M233 34 382 91M235 29l-5 10m155 47-5 10"
              data-for="length"
            />
            <path
              d="M371 108H393M371 141H393M385 104V141L371 194m9-81 10-10m-10 43 10-10"
              data-for="height"
            />
          </>
        )}
      </g>
    </>
  );
}

function Wall({ module, brick, direct }: { module: ModuleId; brick: string; direct: boolean }) {
  return (
    <>
      <path d="M100 190h237l23 10H120Z" fill="#37687b" opacity=".15" stroke="none" />
      <path d="M134 64 105 49H307L336 64Z" fill={module === "building" ? "#eec89f" : "#cfdee0"} />
      <path d="M105 49 134 64V189L105 174Z" fill="#a1b6ba" />
      <path d="M134 64H336V189H134Z" fill={module === "painting" ? "#e0ebea" : brick} />
      {module === "plastering" && (
        <>
          <path
            d="M139 70H266L290 81 278 89 293 98 287 117 302 123 320 139 336 134V189H139Z"
            fill="#cddbdd"
            stroke="#526f7b"
          />
          <path
            d="M150 83h80m-63 20h110m-101 6h94m-125 49h68m15 15h80M152 144h140"
            stroke="#f3f4ec"
            strokeWidth="3"
          />
          <path d="M134 64 140 70V189H134Z" fill="#eff3ef" />
          <path d="M137 69 177 29H299m-163 33-5 12 11-5" className="leaders" data-for="thickness" />
        </>
      )}
      {module === "painting" && (
        <>
          <path
            d="M135 65H243V181L240 174V182L236 174H219L216 184V180L212 179V185L209 180H174V187H135Z"
            fill="#4c8499"
            stroke="none"
          />
          <path
            d="M154 68V166M170 81v105M187 65v105M226 67v110"
            stroke="#6c99a9"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path d="M171 107H159V87H244V116L203 130V159" fill="none" strokeWidth="4" />
          <path d="M174 77h58v24h-58a6 12 0 0 1 0-24Z" fill="#e9c16d" />
          <ellipse cx="232" cy="89" rx="6" ry="12" fill="#f5e8c6" />
          <path d="M174 81h54m-56 16h56" stroke="#fff2cf" />
          <rect x="197" y="148" rx="4" width="12" height="33" fill="#efa93d" />
        </>
      )}
      <g className="leaders">
        {direct ? (
          <path d="M236 212v-48m-5 6 5-6 5 6" data-for="area" />
        ) : (
          <>
            <path d="M127 64H58m69 125H58M70 57V196M64 70l12-12m-12 137 12-12" data-for="height" />
            <path
              d="M134 197V223M336 197V223M123 211H347M128 217l12-12m190 12 12-12"
              data-for="width"
            />
          </>
        )}
      </g>
    </>
  );
}

function Floor({ dots, direct }: { dots: string; direct: boolean }) {
  return (
    <>
      <path d="M80 121 220 61 360 121 220 185Z" fill="#37687b" opacity=".13" stroke="none" />
      <path d="M95 103 220 48 345 103V117L220 172 95 117Z" fill="#98b5c0" />
      <path d="M95 103 220 158 345 103V117L220 172 95 117Z" fill={dots} stroke="none" />
      <path d="M95 103 220 48 345 103 220 158Z" fill="#e7f1ed" />
      <g strokeWidth="1">
        <path d="M120 92l125 55M145 81l125 55M170 70l125 55M195 59l125 55M245 59 120 114M270 70 145 125M295 81 170 136M320 92 195 147" />
      </g>
      <path d="M170 103 220 81 270 103 220 125Z" fill="#244c60" opacity=".32" />
      <path d="M170 73 220 51 270 73 220 95Z" fill="#ffd075" />
      <path d="M170 73 220 95 270 73V78L220 100 170 78Z" fill="#eea847" />
      <g className="leaders">
        {direct ? (
          <path d="M220 31V73" data-for="tileArea" />
        ) : (
          <>
            <path d="M110 20 192 62m-8 1 8-1-4-7" data-for="tileHeight" />
            <path d="M323 20 247 62m8 1-8-1 4-7" data-for="tileWidth" />
          </>
        )}
        <path d="M80 110 51 124 82 159M47 118l9 13m20-27 9 13" data-for="height" />
        <path d="M358 110 387 124 359 159M392 118l-10 13m-20-27-9 13" data-for="width" />
        <path d="M220 168V208m-4-37 4-7 4 7" data-for="thickness" />
      </g>
    </>
  );
}

export function MeasurementGuide({ module, fields }: { module: ModuleId; fields: RawFields }) {
  const t = useTranslations(),
    locale = useLocale(),
    id = useId();
  const dots = "url(#" + id + "-dots)",
    brick = "url(#" + id + "-brick)";
  const block = fields.brickType?.startsWith("block");
  const direct = fields.method !== "dimensions";
  return (
    <div className="measure-guide" dir="ltr" role="group" aria-label={t("calc.guide")}>
      <svg
        viewBox="0 0 440 236"
        width={440}
        height={236}
        stroke="#153b50"
        strokeWidth="1.9"
        strokeLinejoin="round"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <pattern id={id + "-dots"} patternUnits="userSpaceOnUse" width="31" height="23">
            <path
              stroke="none"
              fill="#547582"
              opacity=".66"
              d="M3 5 7 2 9 6 5 8ZM21 7l3-1 2 2-2 3h-3ZM11 17l2-3 4 2-2 4h-3Z"
            />
            <path
              d="M1 18h.8m16-15h.7m11 13h1"
              strokeLinecap="round"
              stroke="#6c8d96"
              strokeWidth="2"
            />
          </pattern>
          <pattern
            id={id + "-brick"}
            patternUnits="userSpaceOnUse"
            x="134"
            y="64"
            width={block ? 67.3 : 40.4}
            height={block ? 62.5 : 25}
            viewBox="0 0 40 25"
            preserveAspectRatio="none"
          >
            <path fill={block ? "#c9d7d8" : "#f3a365"} d="M0 0h40v25H0Z" stroke="none" />
            <path
              d="M0 1H40M0 13H40M.5 0v13m20 0v12"
              stroke="#23465b"
              strokeWidth={block ? 0.8 : 1.25}
            />
            <path d="M2 2h36M2 14h16m4 0h16" stroke="#f9eedb" strokeWidth=".8" />
          </pattern>
        </defs>
        {module === "concrete" ? (
          <Slab dots={dots} direct={direct} />
        ) : module === "tiling" ? (
          <Floor dots={dots} direct={direct} />
        ) : (
          <Wall module={module} brick={brick} direct={direct} />
        )}
      </svg>
      {annotations(module, fields).map(({ name, text, unit = "m", x, y }) => (
        <button
          type="button"
          key={name}
          className="measure-label"
          data-for={name}
          dir={dir(locale)}
          style={{
            insetInlineStart: (locale === "ar" ? 100 - x : x) + "%",
            insetBlockStart: `clamp(1.04rem, ${y}%, 100% - 1.04rem)`,
          }}
          onClick={() => document.getElementById("estimate-" + name)?.focus()}
        >
          {t("fields." + (text ?? name))} <bdi>({t("units." + unit)})</bdi>
        </button>
      ))}
    </div>
  );
}
