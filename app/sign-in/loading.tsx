import { SIGN_IN_TEXT } from "@/components/sign-in/text";
import { SignInLayout } from "@/components/sign-in/sign-in-layout";
import { FormLoading } from "@/components/ui/states";

// The same split page as sign-in, with the form as shimmer, so nothing jumps when it arrives.
export default function Loading() {
  return (
    <SignInLayout name="PeopleHub" tagline={SIGN_IN_TEXT.tagline}>
      <FormLoading />
    </SignInLayout>
  );
}
