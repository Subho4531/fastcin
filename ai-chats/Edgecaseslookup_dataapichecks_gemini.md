# **Indian Brand CINs**

[https\://gemini.google.com/app/2c9f90a87a08aaf1](https://gemini.google.com/app/2c9f90a87a08aaf1)

*User prompt: get me some cin of indian brands*

Response: Here is a list of Corporate Identification Numbers (CINs) for several well-known Indian brands, covering a mix of listed (L), unlisted (U), public (PLC), and private (PTC) entities:

| Brand | Registered Legal Name | Type | CIN |
| :---- | :---- | :---- | :---- |
| **Reliance Industries** | Reliance Industries Limited | Listed Public | L17110MH1973PLC019786 |
| **TCS** | Tata Consultancy Services Limited | Listed Public | L22210MH1995PLC084781 |
| **Infosys** | Infosys Limited | Listed Public | L85110KA1981PLC013115 |
| **HDFC Bank** | HDFC Bank Limited | Listed Public | L65920MH1994PLC080618 |
| **ITC** | ITC Limited | Listed Public | L16005WB1910PLC001985 |
| **Zomato** | Eternal Limited *(formerly Zomato)* | Listed Public | L93030DL2010PLC198141 |
| **Swiggy** | Swiggy Limited | Listed Public | L74110KA2013PLC096530 |
| **Nykaa** | FSN E-Commerce Ventures Limited | Listed Public | L52600MH2012PLC230136 |
| **Delhivery** | Delhivery Limited | Listed Public | L63090DL2011PLC221234 |
| **Ola Electric** | Ola Electric Mobility Limited | Listed Public | L74999KA2017PLC099619 |
| **boAt** | Imagine Marketing Limited | Unlisted Public | U52300MH2013PLC249758 |
| **Flipkart** | Flipkart Internet Private Limited | Unlisted Private | U51109KA2012PTC066107 |
| **Myntra** | Myntra Designs Private Limited | Unlisted Private | U72300KA2007PTC041799 |

### **Quick Copy-Paste List**

L17110MH1973PLC019786  
L22210MH1995PLC084781  
L85110KA1981PLC013115  
L65920MH1994PLC080618  
L16005WB1910PLC001985  
L93030DL2010PLC198141  
L74110KA2013PLC096530  
L52600MH2012PLC230136  
L63090DL2011PLC221234  
L74999KA2017PLC099619  
U52300MH2013PLC249758  
U51109KA2012PTC066107  
U72300KA2007PTC041799

Let me know if you need CINs from a specific industry, more private/unlisted companies, or LLPINs as well.

---

*User prompt: any free api that shows the name*

Response: The Ministry of Corporate Affairs (MCA) does not offer a public, real-time lookup API, so you have three main free options depending on whether you need live data or just a working lookup for an app:

### **1\. data.gov.in (Official & Completely Free)**

The Government of India’s Open Government Data (OGD) portal hosts the MCA **Company Master Data** with a free REST API.

> * **What it returns:** Legal company name, status (Active/Strike Off), ROC, category, class, authorized/paid-up capital, incorporation date, and registered address.  
> * **How to use it:**  
  1. Create a free account on [data.gov.in](https://data.gov.in) and generate an API key from your profile.  
  2. Search for **"Company Master Data"** (or the state-wise RoC master data) and copy its resource\_id.  
  3. Query it by CIN:  
     curl "https\://api.data.gov.in/resource/\<RESOURCE\_ID\>?api-key=\<YOUR\_KEY\>\&format=json\&filters\[CIN\]=L17110MH1973PLC019786"

> * **Trade-offs:** It is a periodic snapshot rather than real-time MCA data, doesn't include directors or LLPINs, and can be slow or rate-limited—so caching responses (e.g., in Redis) is strongly recommended.

### **2\. Business Graph by Compose1 (Free Tier: 20 calls/day)**

A developer-friendly REST API covering 30M+ Indian businesses across both MCA and GST records.

> * **What it returns:** Legal name, business name, status, GSTINs, CIN/LLPIN, and incorporation details.  
> * **Limits:** 20 free API calls per day (no subscription required; pay-as-you-go after that).  
> * **Endpoint:** \[https\://apps.compose1.ai/business\_graph/api/v1\](https\://apps.compose1.ai/business\_graph/api/v1) (pass your key in the X-API-Key header).

### **3\. FileSure API (Free Sandbox on Real Data)**

Built specifically for Indian MCA data (GET /v1/companies/:cin).

> * **What it returns:** Verified company master data (name, status, capital, address, category) synced from MCA.  
> * **Limits:** Free account with a sandbox that runs on real registry data (no credit card required to test). Live production calls are paid (₹5/call).

### **Quick Comparison**

| Option | Free Limit | Data Freshness | Best For |
| :---- | :---- | :---- | :---- |
| **data.gov.in** | Free with API key (rate-limited) | Periodic snapshot | Side projects, assignments, & bulk caching |
| **Business Graph** | 20 calls / day | Regularly updated | Low-volume apps needing MCA \+ GST |
| **FileSure** | Free sandbox (paid live) | Live / daily sync | Testing real MCA schemas before production |

If you're building a demo or portfolio app, **data.gov.in \+ a caching layer** is the most reliable zero-cost setup.

**Sources**

> 1. [Company Data API for India: Add GST and MCA Lookups to Your](https://salarybox.in/blog/company-data-api-for-india-add-gst-and-mca-lookups-to-your-app-for-free/)  
> 2. [India MCA Company Lookup — CIN & Registry Data API \- Apify](https://apify.com/nexgendata/ogd-india-companies-registry/api/openapi)  
> 3. [FileSure API — The MCA data API built for developers](https://api.filesure.in/)

---

*User prompt: Give a cin that doesnt exist but have the format and stisfies that*

Response: U72900MH2026PTC999999

It passes every structural and regex validation check (^\[LU\]\[0-9\]{5}\[A-Z\]{2}\[0-9\]{4}\[A-Z\]{3}\[0-9\]{6}\$), while the 999999 registration sequence ensures it does not exist in the MCA registry (Maharashtra ROC numbers are still in the 400,000s).

### **Breakdown**

| Segment | Value | Meaning |
| :---- | :---- | :---- |
| **Listing Status** | U | Unlisted |
| **NIC Code** | 72900 | Computer-related activities (valid 5-digit industry code) |
| **State Code** | MH | Maharashtra |
| **Incorporation Year** | 2026 | Valid 4-digit year |
| **Company Type** | PTC | Private Limited |
| **ROC Reg. Number** | 999999 | Valid 6-digit format, unassigned |

### **A few more non-existent test CINs**

U72900MH2026PTC999999  
L62011DL2025PLC999998  
U74999KA2024OPC999997  
U15100WB2023NPL999996

---

