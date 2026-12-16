import {registerPlugin} from '@capacitor/core'
// One shared registration for the original collage and derived journal card.
export const results=registerPlugin<{saveCollage(options:{base64:string}):Promise<void>;saveReport(options:{base64:string}):Promise<void>}>('HairMapResults')
