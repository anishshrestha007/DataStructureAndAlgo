// Fictional sample CV used by "Try it with sample data".
// Keep it fictional: this file is public on GitHub, so never put real contact
// details here. The phone number is from Ofcom's range reserved for drama.
const sampleCv = {
  personalInformation: {
    firstName: "Jane",
    lastName: "Doe",
    title: "Software Engineer",
    address: "London, United Kingdom",
    phone: "+44 7700 900123",
    email: "jane.doe@example.com",
    description:
      "Full stack software engineer who enjoys building clean, well-tested React front ends and reliable .NET back ends. Supportive team player who likes simplifying processes and solving tricky problems.",
    photo: "",
    github: "https://github.com/your-username",
    linkedin: "https://www.linkedin.com/in/your-profile/",
  },
  experienceList: [
    {
      id: "sample-exp-1",
      position: "Software Engineer",
      company: "Example Tech Ltd",
      city: "London",
      fromDate: "2021-03",
      toDate: "",
      current: true,
      description:
        "Build and maintain customer-facing React apps used by **50k** people a month\nLed the move from class components to hooks, cutting bundle size by **20%**\nMentor two junior developers through code reviews and pairing",
    },
    {
      id: "sample-exp-2",
      position: "Junior Developer",
      company: "Sample Studio",
      city: "Manchester",
      fromDate: "2019-06",
      toDate: "2021-02",
      current: false,
      description: "Built REST APIs in .NET Core and wrote unit tests for critical payment flows.",
    },
  ],
  skills: ["JavaScript", "TypeScript", "React", "Node.js", ".NET Core", "REST APIs", "Jest", "Git"],
  layout: "classic",
  educationList: [
    {
      id: "sample-edu-1",
      degree: "BSc (Hons)",
      subject: "Computer Science",
      university: "University of Example",
      city: "Leeds",
      fromDate: "2016-09",
      toDate: "2019-06",
      current: false,
    },
  ],
};

export default sampleCv;
