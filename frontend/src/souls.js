// One texture sheet keeps every portrait in the same photographic treatment.
export function galleryOfSouls(menu, roles, create) {
  const cast = document.createElement('div')
  cast.className = 'cast'
  menu.append(cast)
  roles.forEach((role, index) => {
    const b = create(role)
    const image = document.createElement('div')
    image.className = 'likeness'
    image.setAttribute('aria-hidden', 'true')
    image.style.backgroundPosition = (index * 100) / 3 + '% center'
    b.prepend(image)
    cast.append(b)
  })
}
