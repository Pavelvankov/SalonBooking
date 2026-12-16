using System;
using System.Collections.Generic;

namespace SalonBooking.Data;

public partial class AnswerService
{
    public int IdLink { get; set; }

    public int IdAnswer { get; set; }

    public int CrmServiceKey { get; set; }

    public virtual Answer IdAnswerNavigation { get; set; } = null!;
}
