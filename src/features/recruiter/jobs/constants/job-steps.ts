export const jobSteps = [
  {
    title: 'Basic Information',
    fields: ['title', 'categoryId', 'minimumExperience'],
    details: ['department', 'vacancies', 'reference', 'experienceLevel'],
  },
  {
    title: 'Job Description',
    fields: ['summary', 'description'],
    details: [
      'responsibilities',
      'requiredQualifications',
      'preferredQualifications',
      'additionalInformation',
    ],
  },
  {
    title: 'Skills & Qualifications',
    fields: [],
    details: [
      'maximumExperience',
      'education',
      'degreeRequired',
      'certifications',
      'portfolioRequired',
    ],
  },
  {
    title: 'Employment & Location',
    fields: [
      'employmentType',
      'workMode',
      'worldwide',
      'eligibleCountries',
      'authorizationRequired',
    ],
    details: [
      'officeId',
      'hybridAttendance',
      'contractDuration',
      'joiningDate',
      'noticePeriod',
      'weeklyHours',
      'workingDays',
      'flexible',
      'timezones',
      'overlapHours',
      'internationalContractors',
      'visaSponsorship',
      'relocation',
    ],
  },
  {
    title: 'Salary & Benefits',
    fields: ['salaryMin', 'salaryMax', 'currency', 'salaryPeriod', 'salaryVisible'],
    details: ['salaryNegotiable', 'compensation', 'benefitsDescription'],
  },
  {
    title: 'Application Requirements',
    fields: ['resumeRequired', 'coverLetterRequired', 'deadline'],
    details: ['instructions'],
  },
  { title: 'Preview & Publish', fields: [], details: [] },
] as const;
