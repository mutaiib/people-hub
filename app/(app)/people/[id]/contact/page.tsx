import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { editOwnContactAction } from "@/app/(app)/people/actions";
import { Page } from "@/components/ui/page";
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
    <Page title={CONTACT_TEXT.title} back={{ label: CONTACT_TEXT.back, href: profileHref }} width="form">
      <ContactForm
        action={editOwnContactAction.bind(null, target.employeeId)}
        initial={{ phone: contact.phone ?? "", emergencyContact: contact.emergencyContact ?? "" }}
        cancelHref={profileHref}
      />
    </Page>
  );
}
