import { handleSignIn } from "@/app/actions/auth";
import SignIn from "@/app/sign-in";
import { FaFileCode } from "react-icons/fa";
import { HiMiniSquare3Stack3D } from "react-icons/hi2";
import WelcomeMigrationAnimation from "./ui/WelcomeMigrationAnimation";
import WelcomePageCard from "./WelcomePageCard";

export default function WelcomePage() {
  return (
    <div className="flex flex-col">
      <main className="py-3">
        <div className="xl:flex xl:flex-row gap-12">
          <div className="flex flex-col">
            <h1 className="hero font-semibold text-gray-700 mb-12">
              Welcome to <br /> Light Rider{" "}
              <span className="color-brand-primary">PQC</span>.
            </h1>
            <div className="flex flex-col xl:flex-row xl:gap-8 xl:mb-2 mb-12">
              <div className="flex flex-col xl:justify-center w-full">
                <div className="flex flex-col mb-8">
                  <h2 className="font-semibold text-gray-500 text-2xl mb-2">
                    Get post-quantum security, today.
                  </h2>
                  {/* <p>
                  Run circuits on quantum processors and simulators from{" "}
                  <span className="font-medium">Rigetti</span> and{" "}
                  <span className="font-medium">IQM</span> .
                </p> */}
                </div>
                <div className="flex flex-col mb-12">
                  <div className="flex flex-row gap-2 mb-3">
                    <div>
                      <SignIn register onSignIn={handleSignIn} />
                    </div>
                  </div>
                  <div>
                    <p className="text-sm">
                      Need a custom solution?{" "}
                      <a
                        href="https://www.lightriderinc.com/contact"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="brand-link"
                      >
                        Contact us
                      </a>
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex w-full xl:justify-center xl:hidden xl:items-center drop-shadow-[0_10px_10px_rgba(0,0,0,0.25)]">
                <WelcomeMigrationAnimation />
              </div>
            </div>
            <div>
              <h2 className="mb-4 font-semibold text-gray-600">
                Getting started
              </h2>
              <div className="flex flex-col gap-3">
                <div className="flex flex-row gap-3">
                  <WelcomePageCard
                    href="/applications"
                    title="Explore post-quantum security applications"
                    icon={HiMiniSquare3Stack3D}
                    description="Post-quantum security applications and tools."
                  />
                  <WelcomePageCard
                    href="https://docs.lightriderinc.com/"
                    title="SDK documentation"
                    external
                    icon={FaFileCode}
                    description="Discover vulnerabilities and how to protect against future quantum threats."
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="hidden xl:flex w-full xl:justify-center  xl:items-center drop-shadow-[0_10px_10px_rgba(0,0,0,0.25)]">
            <WelcomeMigrationAnimation />
          </div>
        </div>
      </main>
    </div>
  );
}
