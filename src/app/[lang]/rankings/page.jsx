import Rankings,{rankMetadata} from '../../../views/rankings/page'
export async function generateMetadata({params}){return rankMetadata((await params).lang)}
export default async function Page({params}){return <Rankings locale={(await params).lang}/>}
