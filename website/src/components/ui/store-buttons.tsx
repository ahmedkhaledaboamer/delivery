import type { Dictionary } from "@/i18n";
import { cn } from "@/lib/cn";
import { APP_STORE_URL, PLAY_STORE_URL } from "@/lib/site";
import { AppleIcon, PlayIcon } from "./brand-icons";

function StoreButton({ href, small, big, icon }: { href: string; small: string; big: string; icon: React.ReactNode }) {
  return (
    <a
      href={href}
      className="glass group inline-flex h-14 items-center gap-3 rounded-2xl px-5 text-white transition duration-300 ease-out-expo hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/10"
    >
      {icon}
      <span className="flex flex-col text-start leading-tight">
        <span className="text-[11px] text-white/60">{small}</span>
        <span className="text-[17px] font-semibold" dir="ltr">
          {big}
        </span>
      </span>
    </a>
  );
}

export function StoreButtons({ dict, className }: { dict: Dictionary["cta"]; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-3", className)}>
      <StoreButton
        href={APP_STORE_URL}
        small={dict.appStoreSmall}
        big={dict.appStore}
        icon={<AppleIcon className="size-7" />}
      />
      <StoreButton href={PLAY_STORE_URL} small={dict.playSmall} big={dict.play} icon={<PlayIcon className="size-6" />} />
    </div>
  );
}
