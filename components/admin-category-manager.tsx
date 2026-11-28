"use client";

import { useActionState } from "react";
import {
  addCategoryAction,
  deleteCategoryAction,
  renameCategoryAction,
  type CategoryActionState,
} from "@/app/admin/categories/actions";

const initialState: CategoryActionState = {};

export type AdminCategoryItem = { id: string; name: string; eventCount: number };

export function AdminCategoryManager({ categories }: { categories: AdminCategoryItem[] }) {
  const [state, formAction, pending] = useActionState(addCategoryAction, initialState);
  return <div className="category-manager">
    <form className="category-add-form" action={formAction}>
      <div className="category-add-copy"><span className="category-panel-kicker">CATEGORY LIBRARY</span><strong>Add a category</strong><p>Keep your event listings organized with clear categories.</p></div>
      <label htmlFor="new-category-name">Category name<input id="new-category-name" name="name" maxLength={60} placeholder="e.g. Music" required /></label>
      <button className="button button-dark" type="submit" disabled={pending}>{pending ? "Adding..." : "Add category"}<span aria-hidden="true">＋</span></button>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      {state.success && <p className="form-success" role="status">{state.success}</p>}
    </form>
    {categories.length === 0 ? <div className="admin-empty"><h2>No categories yet.</h2><p>Add a category before creating an event.</p></div> : <section className="category-library"><div className="category-library-heading"><div><span className="category-panel-kicker">YOUR CATEGORIES</span><h2>Manage categories</h2></div><span>{categories.length} {categories.length === 1 ? "category" : "categories"}</span></div><div className="category-list">{categories.map((category) => <CategoryRow key={category.id} category={category} />)}</div></section>}
  </div>;
}

function CategoryRow({ category }: { category: AdminCategoryItem }) {
  const [renameState, renameAction, renaming] = useActionState(renameCategoryAction, initialState);
  const [deleteState, deleteAction, deleting] = useActionState(deleteCategoryAction, initialState);
  return <article className="category-row">
    <form action={renameAction} className="category-rename-form">
      <input type="hidden" name="categoryId" value={category.id} />
      <label><span className="sr-only">Category name</span><input key={category.name} name="name" defaultValue={category.name} maxLength={60} required /></label>
      <span className="category-event-count"><strong>{category.eventCount}</strong>{category.eventCount === 1 ? "event" : "events"}</span>
      <button className="button button-outline" type="submit" disabled={renaming}>{renaming ? "Saving..." : "Save"}</button>
    </form>
    <form action={deleteAction} className="category-delete-form" onSubmit={(event) => { if (!window.confirm(`Delete the “${category.name}” category?`)) event.preventDefault(); }}>
      <input type="hidden" name="categoryId" value={category.id} />
      <button className="table-action danger" type="submit" disabled={deleting}>{deleting ? "Deleting..." : "Delete"}</button>
    </form>
    {(renameState.error || deleteState.error) && <p className="form-error" role="alert">{renameState.error || deleteState.error}</p>}
    {(renameState.success || deleteState.success) && <p className="form-success" role="status">{renameState.success || deleteState.success}</p>}
  </article>;
}
