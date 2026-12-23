/**
 * Local photographs for the branch cards, keyed by branch slug.
 * Branches without a photo here use their page hero image instead.
 * `credit` is shown on the Photo credits page: the photo licences require it.
 */
const CC_BY = { name: "CC BY 2.0", url: "https://creativecommons.org/licenses/by/2.0/" };
const CC_BY_SA = { name: "CC BY-SA 2.0", url: "https://creativecommons.org/licenses/by-sa/2.0/" };

export const BRANCH_CARD_PHOTOS = {
  "chadwell-heath": {
    src: "./assets/images/branch-cards/chadwell-heath.jpg",
    alt: "London Pentecostal Church building in Chadwell Heath",
  },
  chelmsford: {
    src: "./assets/images/branch-cards/chelmsford.jpg",
    alt: "Chelmsford Cathedral",
    credit: {
      title: "Chelmsford Cathedral",
      author: "Jules & Jenny",
      url: "https://www.flickr.com/photos/78914786@N06/14983574589",
      license: CC_BY,
    },
  },
  harlow: {
    src: "./assets/images/branch-cards/harlow.jpg",
    alt: "Narrowboats on the river along the Stort Valley Way near Harlow",
    credit: {
      title: "Stort Valley Way",
      author: "martin_vmorris",
      url: "https://www.flickr.com/photos/24108242@N05/50055189956",
      license: CC_BY_SA,
    },
  },
  basildon: {
    src: "./assets/images/branch-cards/basildon.jpg",
    alt: "Boats on the creek at Wat Tyler Country Park, Basildon",
    credit: {
      title: "Creek view, Wat Tyler Country Park",
      author: "Jim Osley",
      url: "https://commons.wikimedia.org/wiki/File:Creek_view,_Wat_Tyler_Country_Park_-_geograph.org.uk_-_5757516.jpg",
      license: CC_BY_SA,
    },
  },
  "south-london": {
    src: "./assets/images/branch-cards/south-london.jpg",
    alt: "Danson House in Danson Park, Bexleyheath",
    credit: {
      title: "Danson House",
      author: "Marathon",
      url: "https://commons.wikimedia.org/wiki/File:Danson_House_-_geograph.org.uk_-_6725380.jpg",
      license: CC_BY_SA,
    },
  },
  "branch-577260e2-0b63-4b6a-af48-e033d8b9d404": {
    src: "./assets/images/branch-cards/southend-on-sea.jpg",
    alt: "Pier at Southend-on-Sea at sunset",
    credit: {
      title: "Southend on Sea Pier at Sunset",
      author: "Nick Page Photos",
      url: "https://www.flickr.com/photos/27506472@N04/52621575170",
      license: CC_BY,
    },
  },
};
