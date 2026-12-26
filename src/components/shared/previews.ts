export type PieceName = "booth" | "player" | "statue" | "clock" | "badge";

type Look = "--day" | "--night" | "--day-phone" | "--night-phone" | "--day-short" | "--night-short";

/** Tiny pictures of the pieces, made with tools/previews. */
export const previews: Record<PieceName, Record<Look, string>> = {
  booth: {
    "--day": "url(data:image/webp;base64,UklGRugAAABXRUJQVlA4INwAAABQBgCdASooABYAPqlEnEmmI6KhNVQMAMAVCWoAsRuqAxCqr2jfjPJ4G/WRx+uqxBmPs0lq6o+QtUIqkAD++epTByknLFwAfteWreOlGgwPFpPLHT58qlMF0P/iV5SJxW2kPqSeZeIWaazB4nEAwErMdpihTJ+aKRKm7ZG0y0LVwoi/CRTarErSTsu6MDbz3qnJQWgjHBZ9hZXhjMHatLpif11Cagr6qUeBAh2Tg8x3c2rpXKAegcaf6Ys1POAEpcjPDgp9vCwF+ifoM+krX3HArPA8w4v6jZqXbYAA)",
    "--night": "url(data:image/webp;base64,UklGRtQAAABXRUJQVlA4IMgAAACQBgCdASooABYAPq1CnUmmI6MhNVQMAMAViWQAnTKEgphGw+9KCnTWuJZ7QgDSanEJSgtpr7joeUZpiPwAAP79BRR0AQu/Jg+MMb9mwBato4jqXFhAUVkfcGdSda5+TRfHEukuWooae1iplXmqUIyP0mb5H0fAH985lkajFN8oGu8c1mujL+sfjxq4cHt5+ktaJSD//hKoImQptpDJHqKd0M+y6DLtHkdrXUbM2H1ckxnwrjJUGUfwyCvFe/rIoMgESoht3rQAAA==)",
    "--day-phone": "url(data:image/webp;base64,UklGRjIBAABXRUJQVlA4ICYBAAAwBwCdASoYAC0APrFGoEqnI6MhsBVaqOAWCWwArDlBUx5sEqpSUDjACPGlJ8sYmJQlD2sdR8Re+iUaUXSRQGHbBgAA/vR5cUkvr6K0+J0Juu18Rkw16EzH8Q6zGVkjG+6mnwR4EWK/cIko4CXUjP3g36pp0XR6yTYZWXAL5QABukt+3tQzeYJP08xTeorIeP6AB1eN+FUvuFDzKuJd854klRsld5C/PP7JWiURTZSjX1I0O0VKW/hoCcufOMRA/135B2z4P/jJuw08cUad4Y6Hxrb7MV0nCQB4dqtjy8GTTKJCNbzkEan1eVizlRaQ0OqCr/IgsmdtdPrc0mkm97sIRLpohBcqtobL6oi4FfEn3piIW8KCF/lkbRBF/xlvq7to2KGuAAA=)",
    "--night-phone": "url(data:image/webp;base64,UklGRsAAAABXRUJQVlA4ILQAAADwBgCdASoYAC0APqlEnUmmI6MhMBqtUMAVCWQAwQ/CxnhACh7PBnGaQRHnENjnVr9YB40YYWUMNVI0xeb+lxQAAP78yW5n1snwXI/MQjNg+3CkOU/eH1eYPUgKBzgcmupeUCJCo9gdCn0THZ9/2zAO5qtEVGekLU26pQqkN83jjedoiVrNMrliamUo9skfM6hH7UkG+DyT6HfzBZewKq1nL5yJZ2zi9cHfWONECqdZJROx0AA=)",
    "--day-short": "url(data:image/webp;base64,UklGRgABAABXRUJQVlA4IPQAAADwBQCdASoYACMAPp1AmEmlpCKhNUgAsBOJbACl24BAJQMWjWpNYLQcP+oy1KZrGiKeB1QU7PwzUAD+9KoG1SlMwEnGLQu1iB0oqJc/cQYp5H61RgrM/xfHTZasMxUZDh49y+urABFa3vB0SW8vR2Jqr2SZeMqWZuN0gnEwoZvRS3HSWV1+2qnl7OBLx9KEvNm3cYRx9zGJuBZxke4QYH56XGEGzMQyUm94HocqTqoXTAG+T3LSQ8NVwBpmNsTePAWF5Bam1C7uBhleRIJHf1+p2+cIcChXlASDmI7NLjWbwuLu1RqnbRPj9tM6C5zxDrdIN4AA)",
    "--night-short": "url(data:image/webp;base64,UklGRtgAAABXRUJQVlA4IMwAAAAQBgCdASoYACMAPqFAmUmmI6KhNUgAwBQJaACdM0c8qPZC4ApfApGs2BUgb3ilWrwBwm8KdYddwiAA/vlQ3jSj9OyoWwaUbuq+3I+m65btJ8UpP27evoI9DAm4k5EJBu8EDnaAtJ9K84p4R9tjMJ+lq0AKNTvdVfv+eVtCL0wYDObehy64WkbIa0bABKMFxEzwUBNcoVWf/HyCWfvLn7DUW3v5sWUFlgrnbFQe2ahJig0tjI0I2fixgh93zweByfmBAyVQKhYon8KQAAA=)",
  },
  player: {
    "--day": "url(data:image/webp;base64,UklGRqwAAABXRUJQVlA4IKAAAACQBQCdASooABYAPqVEm0mmJCKhNVv4AMAUiWQAwCghX8NogowQjxZ7B31boQrKO7ret8CyAAD++K4uVMD6MI0X9Qbnaf5RMp9P5Zx//4w76Gxr5GjN5BfpFNyYY8FX6BXUR85QR3icdWT1UqUfEOCd8eSr4bqHUjsqpfpo8WrS/bB6KHo8D1LCuX0OzCZCVCOgq384WFN3NdqOTqVgAAAA)",
    "--night": "url(data:image/webp;base64,UklGRqIAAABXRUJQVlA4IJYAAAAQBgCdASooABYAPqFImUmmJKKhNVv4AMAUCWYAvVghX8bPBue6UyYFE/hbqNBbCqdgdffcMr7yTgAA/vdzpvBjnw7QEx1MAggxn4fEzMp+V/NTRqAtFbYuE4QYnVDbW0GwK+wPIBh5OXuaxG80lJCUIqKMkq7wLMxrGu7IhGxsF2eR3AABmefdKUJ6Of03nZ3EdRIwAAA=)",
    "--day-phone": "url(data:image/webp;base64,UklGRvYAAABXRUJQVlA4IOoAAABQBgCdASoYAC0APrFMm0qnJCIhqqwA4BYJYgDH5EXuZPycgjcBwO5kFzsMPyWmwtih/qnG/d3uWIU4AAD+/b5dX5OzaIxU+k1zU+D5bQJnP4Qb3UsyTSo+0YeV5UQeodfiJtsG5SIZt+HXP7CcDaSVFc/Tg5H7JFFf/lwskWMzXD8WX9qebfW3pGnWh/f0hUyFkhJJml17XU0L6LpsUvQ9vuV6R+O4PSLOZ3J7MWlLSenRzl6VuWd7rM71vdSbm+sNATGbXjnZBAivzBgvoVj5B3xU+KY2XqNIRyPGELZJTp7TuTVNsnZIAAA=)",
    "--night-phone": "url(data:image/webp;base64,UklGRuwAAABXRUJQVlA4IOAAAADwBgCdASoYAC0APqlEnEmmI6MhMBqtUMAVCWQAuwA6fX9Eb8W/I3qS/6GpYsA3SEEHjkOVqHozotyinfqi4dIAAP76Xm6J/Juv40L5FOcRtirsXccSnM1/VnrOXcFcf/A4w1Fn9kUEBI2MGsEEeMKfiNpGRHnajLWqtTvzODUX5a6gvfa/0jQ+gxZhX75woFxV0HdNyaoEpB59Xh106n1jmtePkkgol7k3UHLnZB4CrdorLYnIvSrRanDIGhaf31th+6imBsnUfJXhzziGjL31cl3Z6rwa0nXFYClZWYAAAA==)",
    "--day-short": "url(data:image/webp;base64,UklGRpwAAABXRUJQVlA4IJAAAADQBACdASoYACMAPrFKoEunJCMhsBVYAOAWCWcAxcgubWW07tLRgG41LQ/rou+wAAD++hBTQomqkWbCNTzZztPu+s0B+RSoXvSh8bhYimkTNHNZ03Pd5lPYxEOlZ0vVu3+tlfWaiD9De3qNDQ+ydz2/ecw+L/4aoeVpJ+xRv+y1mFm7pvw4+d1xGVI2QalQ4AA=)",
    "--night-short": "url(data:image/webp;base64,UklGRpgAAABXRUJQVlA4IIwAAACwBQCdASoYACMAPrFInEsnJCKhsBVaqOAWCWcAyFwubWYDrYxipKfEj/knAr7kL5AV1/9DglgA/vkKaL/6CdzCRkB0mpGaBiPvSatzpe6OxVPME42FcBBNElFTJwHWHQNE4//jtZx7+d8ZCM8L1J7hO7Hc1mQpY5ZvsDEKQBPgQtFE2+CnzTKgGWgAAA==)",
  },
  statue: {
    "--day": "url(data:image/webp;base64,UklGRmQAAABXRUJQVlA4IFgAAAAQBACdASooABUAPq1MnEmmJKKhMBqqqMAViWkAzyg9A4FDiN84N3DzAAD+9iicpmm/krCd7EF1g5bWJ2728/9DAIMQERkNvUVIF7hVA0Q2kPHdqQcwAAAA)",
    "--night": "url(data:image/webp;base64,UklGRoAAAABXRUJQVlA4IHQAAAAQBQCdASooABUAPqFIm0mmJKKhNVv4AMAUCWUAyRBRfWboW+Q7jNqTsQRSbnjxi/vAAP75CnOewi/fzGHQjtjU5GNO4l/ceCsN2F9bIvK7u29lHWMSpiKSHXOxyksZmoLRX7p0HRjJOwCSGZI9H2LigAAAAA==)",
    "--day-phone": "url(data:image/webp;base64,UklGRooAAABXRUJQVlA4IH4AAAAQBQCdASoYAC0APpU8lkmlo6IhOrzIALASiWkAAS+arsuNckCfws5zJjMHKwXepuAAAP75iK7zV8J6CyxdcgQg+GsNF5TpbtdSZETVxR4nkba2hqdPelx7KxLArL9RJX4Sptpr3lqQEKiAKbinLG181tqm3faQIY/AAUcAAAA=)",
    "--night-phone": "url(data:image/webp;base64,UklGRr4AAABXRUJQVlA4ILIAAAAwBgCdASoYAC0APqlCmkmmI6IhNVgMAMAVCWUAuGMYCk/MpiWKHGmmtM3Mg2sbPkIS95OZ04gIvd4AAP78/zIjG7z9u/GcR9/bbcLMQdSzTKQScxHJam+TJo/yQ6e53H4nV6QK+qEGB4NeEJz4UzWJLgBUkt73krvJoD8W9NBaIwVEmBqCAMz+0oFudjiqKzf1UctLa6tTsb3uwb1dMkNZWmQ9Hntcl5vZGHxFu4rmcW4A)",
    "--day-short": "url(data:image/webp;base64,UklGRogAAABXRUJQVlA4IHwAAAAwBQCdASoYACMAPqVGmkmmJCKhNVv4AMAUiWkA0MwhX8CNQaKRrgRJ2C4/f1aAgSQMAAD++Kyo1WoF6s56kLbNarK+2uS3DnosWzuCZ1dC4vO6Gm1rrvjKIgL050QLr+ZL6o9rdA84VfLJJclCqyf8OgOjGiVDbjQAAAAA)",
    "--night-short": "url(data:image/webp;base64,UklGRqYAAABXRUJQVlA4IJoAAAAwBQCdASoYACMAPrFGnkonI6KhtVQIAOAWCWUAw3A5X8BCt/F1jwb3Pycn2oRVqn6JsAD++cAm2Zmfk1NebQRX+GO3pmDuyE86Y4aKvwoNKMjB8q79smy/eCJ6eoY2Nbyk+JIv2FmP0GlgS69ePgF6djqhOZUF5h+DKJ2zFYVAnEie/6IAenFfNo/ox701ns4D8ocBhPSYAAAA)",
  },
  clock: {
    "--day": "url(data:image/webp;base64,UklGRnwAAABXRUJQVlA4IHAAAADQBACdASooABYAPqlGnUmmJCMhNVv4AMAVCWkA0nBRfWbm4ZK6aYRwxJYKeGJCkAD++yiFbQXY8mDWf2j09IlbmNWb9+KiuSSoU1dgLLF5pLS/G0Y4ajpYUNx0Wt++PFwDRqdGHJHxn9df6K0pEMAA)",
    "--night": "url(data:image/webp;base64,UklGRp4AAABXRUJQVlA4IJIAAAAwBgCdASooABYAPpk+mkmlo6KhNUwAsBMJZQDE2Cza3/spVeR9o2116CbxzOcmwdzU6tcHWWbn2AwAAP74TPLeZpYtq7ukBXJzJftEXSHCeL1qaxcVoZTx+CX4F6YILC7uA3DfgXd6PqirYLbANGgJhF6KbWkk7Xa2dBQ1YCPRk/LIzslLo9foHmx4uwtEuAAAAA==)",
    "--day-phone": "url(data:image/webp;base64,UklGRoQAAABXRUJQVlA4IHgAAAAQBACdASoYAC0APqlCm0mmI6KhOrM4AMAVCWkAAPlkmBfH7eNtWZ5ngAD++FC+81fCQyurYvaHywtYJb/25yE7DitWwnQQQp2RHc9DAtXP5CioNN9OTW+knUzrsvQDLV4jNRHSJ/LYzKveSVHf/ONusEz1CUAAAAA=)",
    "--night-phone": "url(data:image/webp;base64,UklGRqIAAABXRUJQVlA4IJYAAADQBQCdASoYAC0APrFKoEsnJCMhqrgMAOAWCWcAvOBF7WXpko18AtSzjS60oKGGslgYa6+/Ld+sAP765sMC/aktxrO7tHS5No7+uhveMvGxvDdS5srlwWFSGsTauHQlFCvRIwgEORnYsK/O5AzAuk5w6DDtgloiVyvrKy036jx/xBtydstzIOgl0PU2cIso7TMNOoV4AAA=)",
    "--day-short": "url(data:image/webp;base64,UklGRoYAAABXRUJQVlA4IHoAAADwBACdASoYACMAPrFMoEsnJCMhsBVYAOAWCWkAxvQ15EFBOONoCIfxznRYzCq8oAAA/vYur6Li8L+t1L6kk9IVY7oHkwo+dHkUCDESABUEuiDdE3HKr0iislc6suqSS+3RJbHFOoLgwng93knSDwyXZgRbrcaPzoAAAA==)",
    "--night-short": "url(data:image/webp;base64,UklGRqAAAABXRUJQVlA4IJQAAAAQBgCdASoYACMAPq1InEmmJCKhNVQIAMAViWcAwNw5X8Eokg8DWK9oRofb/7a/Fuu/01Ir8iJgUAAA/vkOl6kK6yrDzoUuF2CjsF4axHm41tQRr5gj98bN3f2ZFClOKtOpaEvDLq2mQ1/At7nBFdcxghPs7zPvNNgIPlVKE+sqWEeZihIdTMusdaTIYRCqcEYTAAAA)",
  },
  badge: {
    "--day": "url(data:image/webp;base64,UklGRmgAAABXRUJQVlA4IFwAAABwBACdASooABYAPpFAlUmlpKIhOrzIALASCWcA0Mxu4vuo1udN1tdyZY9dgAD++MKhMxJMKJcjwZc0Pfba05J/cTu9DiBwjptDYfCkk0bd7x++a1HAeey4FVAAAA==)",
    "--night": "url(data:image/webp;base64,UklGRoYAAABXRUJQVlA4IHoAAABQBQCdASooABYAPplAmEmlpCKhOrmYALATCWUAyFxmUODHBkTPjjcfiBLARgbBuk38uwAA/vdWMpEd8wD65Orcb4wh3yMiDR+twYyKwg+T+3pEyEwenSQA3Z4Nlv6YjDzaoXUzQGKR8cED9t7X+lxvPg920vN0WIAAAA==)",
    "--day-phone": "url(data:image/webp;base64,UklGRroAAABXRUJQVlA4IK4AAABwBgCdASoYAC0APqFAmkmmI6KhOrZoAMAUCWUAx2xQ374AGPaDTGczTHQFErqfO3BPDkLWufZuHZiM5dAA/vwTwqwr34JIOQdE6SxH+Ui88yJI6fZBE8ssmvXWz8euwTKwmBO85Bb7qFtmCerlMeKN2+XxiieV90J75RpAuYz1jdMQedE/YWVh2L1ATLnzBuOI1Mk9PGM414nQm8lXrwUsr96bIaxypgiS0fAyAAA=)",
    "--night-phone": "url(data:image/webp;base64,UklGRuwAAABXRUJQVlA4IOAAAADQBgCdASoYAC0APrFQn0unJKKhqrgKAOAWCWUAwNw6fWvZY+VVMkoYo7xe3evI+2lopQEeyBhbp1w7DNeB4DAA/vrqbe6pvR0qHCvY+//lX38qpbHSo0rxEY6DSnWdpCAliF94waJV45+ga50zdARmVMJpytSxywlXa4lZEML6SKKQRTDPLf+xPJZAeYnX4Ttypq8PI0hydbIHVtxa4taKSRGq0Bex39pNKs9ooDlGvzH2RBtPm3fepcFJcup5TIc2w2emu2r1veb/lXUnpJcT3jav2zZth7VLEzb00jgAAA==)",
    "--day-short": "url(data:image/webp;base64,UklGRoYAAABXRUJQVlA4IHoAAAAQBQCdASoYACMAPrFMokunJCMhqrgKAOAWCWcAzJQitnwmuxIHh6zdCED3DNvZxkAAAP76GUaS0g1JzPxXLbC946ITkqPDqWX9hX8XjXMuqp1ATmkWH4iVoOw66dRmafnNFolK1nTAKx3zsI/p3dL5ipbvqashqwgAAA==)",
    "--night-short": "url(data:image/webp;base64,UklGRroAAABXRUJQVlA4IK4AAABQBgCdASoYACMAPq1GnkmmI6KhMBVdUMAViWUAxzAubWNUGGndPN+7xVzqOA7LF2WL951w+8yoNBsEAAD++RBj5OL8axhZpVdRoescYXS1djJbTyuSmnOO13IJYtH7957ZFN80RTpa2gw+qg/Orw/wilKZaUtPnRbcZOX7T41mirMeZXRBUOAOFmYYYVOyu794G8BmzNnhPRq1YYXa2sWUqksmWpQXtYFe96AZgAA=)",
  },
};
