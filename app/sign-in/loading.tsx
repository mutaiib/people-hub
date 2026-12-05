import { SIGN_IN_TEXT } from "@/components/sign-in/text";
import { WelcomePage } from "@/components/ui/page";
import { FormLoading } from "@/components/ui/states";

// The same split page as sign-in, with the form as shimmer, so nothing jumps when it arrives.
export default function Loading() {
  return (
    <WelcomePage name="PeopleHub" tagline={SIGN_IN_TEXT.tagline}>
      <FormLoading />
    </WelcomePage>
  );
}
