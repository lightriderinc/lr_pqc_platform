"use client";

import LRButton from "@/components/ui/LRButton";

type Props = {
  onSignIn: () => Promise<void>;
  register?: boolean;
};

const SignIn = ({ onSignIn, register = false }: Props) => {
  return (
    <LRButton
      type="button"
      variant="primary"
      className="w-full min-w-[110px]"
      onClick={() => {
        onSignIn();
      }}
    >
      {register ? "Create an account" : "Log in"}
    </LRButton>
  );
};

export default SignIn;
