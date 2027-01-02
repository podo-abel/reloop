type Props = {
  name: string
  photo: string | null
  // Size and text size, for example "w-12 h-12 text-headline-sm".
  className: string
}

// A profile photo. People without a photo get the first letter of their name.
export default function Avatar({ name, photo, className }: Props) {
  if (photo) {
    // The name is always next to the photo, so screen readers can skip it.
    return <img src={photo} alt="" className={`${className} shrink-0 rounded-full object-cover`} />
  }

  return (
    <span
      aria-hidden="true"
      className={`${className} shrink-0 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-medium`}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  )
}
