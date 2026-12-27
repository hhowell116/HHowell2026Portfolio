import { motion } from "framer-motion";

import { styles } from "../styles";
// import { ComputersCanvas } from "./canvas";
import DevFlow from "./canvas/DevFlow";
import SmartWarehouse from "./canvas/SmartWarehouse";

// Preview only: add ?hero=flow to compare with the terminal animation.
const showFlow = new URLSearchParams(window.location.search).get("hero") === "flow";

const Hero = () => {
  return (
    <section className={`relative w-full h-[515px] sm:h-screen mx-auto overflow-visible`}>
      <div
        className={`pointer-events-none absolute inset-0 z-10 top-[80px] sm:top-[120px] max-w-7xl mx-auto ${styles.paddingX} flex flex-row items-start gap-5`}
      >
        <div className='flex flex-col justify-center items-center mt-5'>
          <div className='w-5 h-5 rounded-full bg-[#915EFF]' />
          <div className='w-1 sm:h-80 h-40 violet-gradient' />
        </div>

        <div>
          <h1 className={`${styles.heroHeadText} text-white`}>
            Hi, I'm <span className='text-[#915EFF]'>Hayden</span>
          </h1>
          <p className={`${styles.heroSubText} mt-2 text-white-100`}>
            Software developer building ERP integrations, <br className='sm:block hidden' />
            warehouse systems and business automation
          </p>
        </div>
      </div>

      {/* <ComputersCanvas /> */}
      <div className='absolute left-0 right-0 top-[325px] bottom-0 sm:left-0 sm:right-0 sm:top-[180px] sm:bottom-[-80px]'>
        {showFlow ? <DevFlow /> : <SmartWarehouse />}
      </div>
    </section>
  );
};

export default Hero;
