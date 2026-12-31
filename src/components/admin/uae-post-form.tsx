import { AdminForm } from "@/components/admin/admin-form";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { saveUaePost } from "@/app/uae-admin/post-actions";

type Post = {
  id: string;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  body: string;
  tags: string[];
  status: "DRAFT" | "PUBLISHED";
  publishedAt: Date | null;
};

/** The form for writing an article for techzoid.ae. */
export function UaePostForm({ post }: { post?: Post }) {
  return (
    <AdminForm
      action={saveUaePost}
      submitLabel={post ? "Save article" : "Create article"}
      pendingLabel="Saving…"
      hidden={post ? { id: post.id } : undefined}
    >
      <Field name="title" label="Title" required>
        <Input name="title" required maxLength={200} defaultValue={post?.title ?? ""} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="slug" label="Web address" hint="Leave empty to make it from the title. Appears as techzoid.ae/blog/your-address.">
          <Input name="slug" maxLength={80} defaultValue={post?.slug ?? ""} />
        </Field>
        <Field name="category" label="Category" required>
          <Input name="category" required maxLength={80} defaultValue={post?.category ?? ""} />
        </Field>
      </div>
      <Field name="excerpt" label="Summary" required hint="Shown on the blog list and as the search description.">
        <Textarea name="excerpt" rows={3} required maxLength={400} defaultValue={post?.excerpt ?? ""} />
      </Field>
      <Field name="body" label="Article" required hint="Plain text with Markdown headings, lists, bold and links. Do not type prices: a price must come from the price table.">
        <Textarea name="body" rows={20} required maxLength={60000} defaultValue={post?.body ?? ""} className="font-mono text-[13px]" />
      </Field>
      <Field name="tags" label="Tags" hint="One per line, up to 12.">
        <Textarea name="tags" rows={3} defaultValue={post?.tags.join("\n") ?? ""} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="status" label="Status" required hint="Only a published article appears on techzoid.ae.">
          <Select name="status" defaultValue={post?.status ?? "DRAFT"}>
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
          </Select>
        </Field>
        <Field name="publishedAt" label="Publish date" hint="Empty means today when published. A future date keeps it hidden until then.">
          <Input type="date" name="publishedAt" defaultValue={post?.publishedAt?.toISOString().slice(0, 10) ?? ""} />
        </Field>
      </div>
    </AdminForm>
  );
}
