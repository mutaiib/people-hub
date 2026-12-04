import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/VStack";
import { editOwnContactAction } from "@/app/(app)/people/actions";
import { NoAccess } from "@/components/no-access";
import { ContactForm } from "@/components/people/contact-form";
import { COMMON_TEXT, CONTACT_TEXT } from "@/components/people/text";
import { authorize, employeeTarget } from "@/lib/auth/guard";
import { getContact } from "@/lib/data/people";

type Params = Promise<{ id: string }>;

// Edit my contact details: /people/[id]/contact (contracts/routes.md). Only the person themselves.

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const target = await employeeTarget(id);
  return { title: target ? CONTACT_TEXT.title : COMMON_TEXT.pageNotFound };
}

export default async function EditContactPage({ params }: { params: Params }) {
  const { id } = await params;
  const target = await employeeTarget(id);
  if (!target) notFound();

  const gate = await authorize("employee.edit_own_contact", target);
  if (!gate.ok) return <NoAccess />;
  const contact = await getContact(gate.grant);
  if (!contact) notFound();

  const profileHref = `/people/${target.employeeId}`;

  return (
    <VStack gap={4} padding={6}>
      <VStack gap={3}>
        <Link href={profileHref} isStandalone hasUnderline>
          {CONTACT_TEXT.back}
        </Link>
        <Heading level={1}>{CONTACT_TEXT.title}</Heading>
      </VStack>
      <ContactForm
        action={editOwnContactAction.bind(null, target.employeeId)}
        initial={{ phone: contact.phone ?? "", emergencyContact: contact.emergencyContact ?? "" }}
        cancelHref={profileHref}
      />
    </VStack>
  );
}
