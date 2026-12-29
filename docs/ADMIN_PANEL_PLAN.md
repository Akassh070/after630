# After630 admin panel: poora plan

29 December 2026. Sab steps ban gaye hain. Live server par chalana baaki hai: [guide](DIGITALOCEAN_GUIDE.md).

**Maqsad:** naya event, trip, photo, price, date, seat, FAQ ya booking ka kaam bina code ke ho. Panel isi website ke andar `/admin` par chalega, phone aur laptop dono par. Purane `after630-admin` aur `after630-api` folders ko nahi chhedenge.

## 1. Panel ke pages

| Page | Kya hoga |
|---|---|
| Home | Agla event/trip, biki aur bachi seats, aaj ki bookings, aur "dhyan do" list: refund baaki, recap baaki, adhoore drafts |
| Events | Naya, edit, copy, preview, publish, hide, cancel, date badalna, archive |
| Trips | Wahi sab, saath mein dates, cities, packages aur day plan |
| Bookings | List, search, guest list, WhatsApp booking jodna, cancel, refund, download |
| Interested log | Jo log agle event ke baare mein poochte hain: naam, phone, kis cheez mein interest, note |
| Photos & videos | Upload, dobara use, description, focus point |
| Website text | FAQ, homepage ka plan, contact, aur "last evening" wali lines |
| Settings | Password, logged-in devices, activity log |

## 2. Events

**Form ke hisse**
1. **Basic:** title, link, city, category, chhota aur lamba description, cover photo, partners
2. **Date aur jagah:** start, end, venue, map link
3. **Booking:** price, online seats, min aur max age, online payment on/off
4. **Plan:** kya hoga, timeline, kya included hai, kya nahi, jaanne wali baatein, kaise book karein
5. **Game:** situations aur moods (homepage ki chits bhi yahin se aati hain)
6. **FAQ**
7. **Recap (event ke baad):** text, video, gallery, highlights

**Kaam karne ka tareeka**
- **Copy event:** purane event se naya draft. Date, bookings aur recap copy nahi honge.
- **Draft aur live alag:** live event ko edit karne par website tab tak nahi badlegi jab tak “Update website” na dabao.
- **See how it looks:** website par daalne se pehle asli page jaisa dikhega. Private link kisi ko bhej bhi sakte ho.
- **Kya baaki hai:** form hisson mein khulta hai aur har hissa batata hai kitna baaki hai. Adhoora event website par nahi jayega.
- **Autosave**, aur purane versions par wapas jaana.
- Event khatam hote hi khud "Completed" ho jayega. Recap daalna yaad dilaya jayega.
- "Evening" shabd kai buttons aur headings mein likha hai. Din ke event ke liye ye event ke type se badlega.

## 3. Trips

Event wali saari suvidha, aur:
- Title, tagline, region, jagah, duration, kiske liye hai, photos, video, brochure
- Day-by-day plan, included/not included, stay aur travel, packing list, FAQ, age range
- **Dates:** har date ki apni start, end, seats, status aur note
- **Cities aur packages:** har date ke andar city, uske package, price aur kya milega
- Ek date ko copy karke nayi date banana
- "Dates jaldi aayengi" wali trip: sirf WhatsApp enquiry, online payment nahi
- Google wala title/description khud banega, chaho to badal sakte ho

## 4. Bookings

- Filter: event/date, paid, pending, refund baaki, refunded. Search: naam, phone, booking code.
- Booking mein: sab logon ke naam aur age, amount, payment status, private note, Call aur WhatsApp button.
- **WhatsApp booking jodna:** wahi seat count use hoga jo website karti hai, isliye double booking nahi hogi. Cash/UPI/free aur amount likh sakte ho.
- **Seats rokna:** partner ya team ke liye.
- **Galti theek karna:** naam ya phone sudharna, kisi aur ko seat dena, dusri date par le jaana.
- **Guest list:** "Aa gaya" button, kitne aaye uski ginti, print aur Excel ke liye download.
- **Age check:** guest list mein age saath dikhegi. "Entry nahi di" ka option, us seat ka refund nahi.
- **Booking cancel:** refund rule khud batayega ki paisa wapas banta hai ya nahi. Seat wapas khulegi. Abhi seat apne aap wapas nahi khulti.
- **Kisi ki personal details mitana:** maangne par phone, naam, age aur profession hatenge, payment record rahega.

## 5. Cancel ya date badalna

**Event cancel**
1. Panel dikhayega kitni bookings aur kitna paisa wapas karna hai.
2. Online booking turant band. Page par "Cancelled" dikhega, link nahi tootega.
3. Har booking ke saath WhatsApp message taiyaar milega.
4. Refund ki list, jab tak sab poore na hon.

**Abhi ka ek gap jo isme theek hoga:** event cancel hote waqt koi payment beech mein ho, to abhi ka code use seat de dega. Naya code us paise ko wapas karega.

**Date badli:** sab bookings nayi date par rahengi, sabko batane ki list banegi, aur jo nahi aa sakte unka refund kar sakte ho.

## 6. Galti rokne wale rules

- Booking aane ke baad event ka link aur trip date ki pehchaan lock.
- Seats biki hui ginti se kam nahi ho sakti.
- Price ya age badalne se purani bookings nahi badlengi.
- Jis event/trip mein bookings hain wo delete nahi hoga, sirf archive.
- Do tabs mein ek saath edit karne par ek ka kaam chupchaap nahi mitega, warning aayegi.
- Booking se pehle live page ka link badla to purana link naye par bhej dega.
- **Pay online** aur **Enquire on WhatsApp** dono hamesha rahenge.

## 7. Photos aur videos

- Phone ya laptop se seedha Cloudinary par upload. Badi photo pehle phone mein hi chhoti hogi.
- Cloudinary ke free plan ki limit: photo 10 MB, video 100 MB. Account par asli limit banate waqt dekhenge.
- Har photo ka description zaroori, aur focus point taaki chehra na kate.
- Order badalna, ek saath kai photos, use ho rahi photo delete karne par rok.
- iPhone ki HEIC photo asli phone par test karni hai.

## 8. Website text

Ye lines abhi code mein likhi hain aur agle event ke baad purani ho jayengi:

| Jagah | Ab kya hoga |
|---|---|
| Events page: "This was the plan at Strangers & Stories 2.0" | Last event se khud |
| About page: 1.0 aur 2.0 ki kahani, photos | Panel se edit |
| FAQ: "How much does it cost?" (₹299), "What happens?" | Panel se edit |
| Homepage ke FAQ | Panel mein select karo |
| Homepage: travel plan aur "what we want to do next" | Panel se edit |
| WhatsApp number, Instagram | Panel se edit |
| Homepage par chhoti announcement line | Panel se on/off |

## 9. Login aur suraksha

- Mazboot password, sirf hash save hoga. Galat password baar baar ho to kuch der block.
- Har page aur har button par server login check karega.
- Saare devices se logout. Password bhoolne par server se ek command se naya set hoga.
- Meta Pixel aur Google Analytics panel mein band. Google par panel nahi dikhega.
- Activity log: kisne kya aur kab badla.
- Logs mein customer ka phone ya naam nahi.

## 10. Website band na ho

- Pages pehle se bane rahenge, isliye wo tez khulenge. Publish par sirf wahi pages naye banenge, deploy nahi chahiye.
- Database band ho to bane hue pages chalte rahenge. Us waqt booking aur panel nahi chalenge.
- **Backup:** Atlas ke free plan mein backup apne aap nahi hota. Server roz ek copy banayega, purani copies hatayega, aur wapas laane ka tareeka test karenge. Copy server se bahar bhi rakhni hogi.
- Test aur live ka database alag. Test booking live mein kabhi nahi dikhegi.
- Abhi ke events aur trips code se database mein ek baar jayenge. Pages pehle jaise hi dikhne chahiye, ye photo milakar check karenge.

## 11. Jo code mein hi rahega

- Terms, Privacy aur Refund page (paise aur kanoon ka text)
- Payment ke rules: max 6/12 log, "pehla payment, uski seat"
- Design, aur bilkul naye tarah ke page
- Coupon, advance payment, automatic WhatsApp message (abhi nahi chahiye, tay ho chuka)

## 12. Banane ka order

Har step ke baad aap khud chala kar dekhoge.

1. **Login, Events, photo upload.** (ban gaya) Abhi ke events database mein, preview, publish, versions.
2. **Bookings.** (ban gaya) Guest list, WhatsApp booking, cancel, refund, date badalna, interested log.
3. **Trips.** (ban gaya) Dates, cities, packages, day plan.
4. **Website text, recap, home, backup, poori testing.** (ban gaya)

**Testing:** galat password, bina login ke URL, do log ek saath last seat, WhatsApp aur online booking ek saath, seats kam karna, cancel ke beech payment, database band, chhota phone, dark mode, aur purane saare tests.

**Zaroori shart:** live website par panel tabhi chalega jab DigitalOcean par Node server chalu ho ([guide](DIGITALOCEAN_GUIDE.md)). Tab tak panel laptop par chalega.

## 13. Tay ho chuke 2 faisle

| Sawaal | Faisla |
|---|---|
| Refund panel se ho ya Cashfree dashboard se? | **Panel se.** Event cancel hone par 30 refund haath se karna mushkil hai. Paisa sirf usi payment par wapas ja sakta hai, aur har refund se pehle confirm poochega. |
| Event ke din helper ko alag login? | **Haan.** Helper sirf guest list dekhe aur "Aa gaya" dabaye. Price, paisa aur edit uske paas nahi. |
