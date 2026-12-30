import {dateOffset} from './domain.mjs'
// All names and opportunities are fictional and exist only as demo records.
export function exampleApplications(today) {
  const date=days=>dateOffset(today,days)
  return [
    {company:'Northstar Labs',role:'Frontend Developer',location:'Bengaluru',source:'Career page',stage:'interview',priority:'high',appliedOn:date(-7),followUp:date(2),notes:'Prepare React and JavaScript examples.'},
    {company:'Bluevale Systems',role:'Node.js Developer',location:'Remote',source:'Job board',stage:'screening',priority:'high',appliedOn:date(-5),followUp:date(0),notes:'Review SQL queries and HTTP APIs.'},
    {company:'Pinecroft Digital',role:'Full Stack Engineer',location:'Bengaluru',source:'Referral',stage:'applied',priority:'normal',appliedOn:date(-3),followUp:date(3),notes:'Follow up after the initial review period.'},
    {company:'Asterline Analytics',role:'Data Analyst',location:'Hyderabad',source:'Career page',stage:'applied',priority:'normal',appliedOn:date(-9),followUp:date(-1),notes:'Prepare dashboard and SQL project walkthrough.'},
    {company:'Marblewave Tech',role:'Software Engineer Trainee',location:'Chennai',source:'Job board',stage:'saved',priority:'high',followUp:null,notes:'Review the role and prepare a tailored resume.'},
    {company:'Cloudmint Studio',role:'Junior React Developer',location:'Remote',source:'Job board',stage:'saved',priority:'normal',followUp:null,notes:''},
    {company:'Cobalt Ridge',role:'Python Developer',location:'Bengaluru',source:'Career page',stage:'rejected',priority:'normal',appliedOn:date(-14),followUp:null,notes:'Closed demo application.'}
  ]
}
