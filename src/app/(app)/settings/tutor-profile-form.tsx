"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { describeError, apiRequest } from "@/lib/api/client";
import type { TutorProfile } from "@/lib/api/types";

/** Tutors keep their application details current while awaiting approval. */
export function TutorProfileForm({ profile }: { profile: TutorProfile | null }) {
  const router = useRouter();
  const [qualification, setQualification] = useState(profile?.qualification ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [pending, setPending] = useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    try {
      await apiRequest<TutorProfile>("/api/proxy/me/tutor-profile/", {
        method: "PATCH",
        body: { qualification, bio },
      });
      toast.success("Tutor details saved.");
      router.refresh();
    } catch (error) {
      toast.error(describeError(error, "Your details could not be saved."));
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <FormField
        id="tutor-qualification"
        label="Qualification"
        value={qualification}
        onChange={(event) => setQualification(event.target.value)}
        description="Shown to administrators when they review your application."
      />
      <div className="space-y-1">
        <label htmlFor="tutor-bio" className="text-sm font-medium">
          Biography
        </label>
        <Textarea
          id="tutor-bio"
          rows={4}
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          placeholder="Share your teaching experience and the students you help."
        />
      </div>
      <SubmitButton pending={pending}>Save tutor details</SubmitButton>
    </form>
  );
}
