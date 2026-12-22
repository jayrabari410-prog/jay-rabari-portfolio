/**
 * Everything the site says about Jay lives in this file.
 * Change it here and the page and the printable resume both update.
 */

export const profile = {
  name: "Jay Rabari",
  firstName: "Jay",
  lastName: "Rabari",
  nameGujarati: "જય રબારી",
  role: "Electrical engineering student",
  college: "L.D. College of Engineering",
  city: "Ahmedabad",
};

export const education = {
  school: {
    name: "S.P. Vidhyalay",
    detail: "12th standard, passed",
  },
  college: {
    name: "L.D. College of Engineering",
    detail: "Electrical Engineering, studying now",
    place: "Ahmedabad",
  },
};

/** One skill per phase of a three-phase supply: red, yellow, blue. */
export const skills = [
  { id: "editing", name: "Editing", phase: "r" },
  { id: "c-language", name: "C language", phase: "y" },
  { id: "power-systems", name: "Power systems", phase: "b" },
] as const;

export interface ContactLink {
  label: string;
  value: string;
  href: string;
}

/**
 * Add real contact details here. They appear at the end of the page and on
 * the resume as soon as the list has something in it. Examples:
 *
 *   { label: "Email", value: "you@example.com", href: "mailto:you@example.com" },
 *   { label: "Phone", value: "+91 00000 00000", href: "tel:+910000000000" },
 *   { label: "LinkedIn", value: "linkedin.com/in/you", href: "https://linkedin.com/in/you" },
 */
export const contact: ContactLink[] = [];

/** Credit for the sample photo in the Editing section. */
export const photoCredit = {
  text: "Atal Bridge, Ahmedabad. Sample photo by Ranjeet Chauhan on Pexels.",
  href: "https://www.pexels.com/photo/view-of-the-atal-pedestrian-bridge-at-sabarmati-riverfront-on-sabarmati-river-in-ahmedabad-gujarat-india-22638520/",
};
