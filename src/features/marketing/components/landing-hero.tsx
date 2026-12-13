import Image from "next/image";

/**
 * The landing page's headline over a laptop showing the dashboard. On wide
 * screens the laptop sits in the bottom-right corner, as in the design; its
 * top-left fades out so the headline reads over it. On narrow screens it
 * follows the headline.
 */
export function LandingHero() {
  return (
    <section
      aria-labelledby="landing-title"
      className="relative flex flex-1 flex-col gap-8 pt-10 sm:pt-16 lg:min-h-[max(calc(100dvh-6.375rem),45.5vw)] lg:pt-[10.25rem]"
    >
      <div className="relative z-10 px-4 sm:px-8 lg:px-[3.5rem]">
        {/* 31rem breaks the headline over the design's four lines at desktop size. */}
        <h1
          id="landing-title"
          className="max-w-[31rem] text-[2.75rem] leading-[0.95] tracking-tight sm:text-[3.5rem] lg:text-[4.125rem] lg:leading-[0.92]"
        >
          We automate salary partitions that ignite financial clarity.
        </h1>
      </div>
      <Image
        src="/landing/dashboard-laptop.png"
        alt="A laptop showing the PaySplit dashboard: unallocated balance, split allocation, total in wallets, next split run and the salary partition."
        width={1190}
        height={653}
        sizes="(min-width: 1024px) 83vw, 150vw"
        preload
        // The image's top-left third is transparent; on narrow screens it is
        // enlarged and shifted left so the laptop fills the width.
        className="-ml-[35%] h-auto w-[150%] max-w-none sm:-ml-[20%] sm:w-[125%] lg:absolute lg:right-0 lg:bottom-0 lg:ml-0 lg:w-[82.6%]"
      />
    </section>
  );
}
