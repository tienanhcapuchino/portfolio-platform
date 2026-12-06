import { notFound } from 'next/navigation';

// Any address without a page of its own: the 404 of the language, inside its layout (PS24).
export default function UnknownPage(): never {
  notFound();
}
