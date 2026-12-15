"use client";

import StackIconMarquee from "../StackIconMarquee";

/* The skill-circle grid ("UI Tools & Dev Stack") was removed at the owner's request;
   the moving icon strip stays, under the ∞ divider that precedes this section. */
export default function Stacks() {
  return (
    <section id="stacks" className="w-full py-6 md:py-12 flex flex-col items-center gap-16">
      <div className="w-full  flex flex-col items-center gap-6">
        {/* Top Divider */}
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#00E586]/40 to-transparent" />

        <StackIconMarquee />

        {/* Bottom Divider */}
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#00E586]/40 to-transparent" />
      </div>
    </section>
  );
}
